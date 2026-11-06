const { Product, sequelize } = require('../models');

/* Venda = pedido PAGO e nao cancelado. Os relatorios antigos somavam todo
   pedido que nao tivesse pagamento "failed" — inclusive os que ainda
   esperavam pagamento (e os que expiraram sem nunca serem pagos). */
const VENDA_SQL = "o.paymentStatus = 'completed' AND o.status <> 'cancelled'";
// O que entrou no caixa: com PIX ha desconto, entao o cobrado e menor que o total.
const VALOR_SQL = 'COALESCE(o.amountCharged, o.totalPrice)';
// Datas sao gravadas em UTC; a loja vive em Brasilia (UTC-3, sem horario de
// verao desde 2019). Sem o ajuste, venda das 21h entrava no dia seguinte.
const FUSO_HORAS = 3;
const DIA_LOCAL_SQL = `DATE(DATE_SUB(o.createdAt, INTERVAL ${FUSO_HORAS} HOUR))`;
const { ESTOQUE_MINIMO_PADRAO, whereParaRepor } = require('../services/StockService');
const logger = require('../utils/logger');

const centavos = (v) => Math.round((parseFloat(v) || 0) * 100) / 100;

/** Meia-noite (horario de Brasilia) do dia de `agora`, em UTC. */
function inicioDoDiaLocal(agora = new Date()) {
  const local = new Date(agora.getTime() - FUSO_HORAS * 3600e3);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), FUSO_HORAS));
}

const diaIso = (d) => new Date(d.getTime() - FUSO_HORAS * 3600e3).toISOString().slice(0, 10);

/** Serie diaria completa: dia sem venda aparece com zero, nao some do grafico. */
function preencherDias(linhas, inicio, dias) {
  const porDia = new Map(linhas.map((l) => [String(l.dia).slice(0, 10), l]));
  return Array.from({ length: dias }, (_, i) => {
    const dia = diaIso(new Date(inicio.getTime() + i * 86400e3));
    const l = porDia.get(dia);
    return { dia, valor: centavos(l?.valor), pedidos: Number(l?.pedidos) || 0 };
  });
}

async function somaVendas(inicio, fim) {
  const [[l]] = await sequelize.query(
    `SELECT COUNT(*) AS pedidos, COALESCE(SUM(${VALOR_SQL}), 0) AS valor FROM orders o
     WHERE ${VENDA_SQL} AND o.createdAt >= :inicio AND o.createdAt < :fim`,
    { replacements: { inicio, fim } },
  );
  return { pedidos: Number(l.pedidos) || 0, valor: centavos(l.valor) };
}

/**
 * GET /api/reports/painel?dias=7|30|90 — tudo que o painel do admin mostra,
 * numa chamada, sobre o mesmo recorte.
 */
exports.getPainel = async (req, res) => {
  try {
    const dias = [7, 30, 90].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30;
    const hoje = inicioDoDiaLocal();
    const amanha = new Date(hoje.getTime() + 86400e3);
    const ontem = new Date(hoje.getTime() - 86400e3);
    const inicio = new Date(amanha.getTime() - dias * 86400e3);
    const inicioAnterior = new Date(inicio.getTime() - dias * 86400e3);
    const recorte = { replacements: { inicio, fim: amanha } };

    const [diaAtual, diaAnterior, periodo, periodoAnterior, porDia, top, formas, acao, produtosBaixos, totalBaixo] = await Promise.all([
      somaVendas(hoje, amanha),
      somaVendas(ontem, hoje),
      somaVendas(inicio, amanha),
      somaVendas(inicioAnterior, inicio),
      sequelize.query(
        `SELECT ${DIA_LOCAL_SQL} AS dia, COUNT(*) AS pedidos, SUM(${VALOR_SQL}) AS valor FROM orders o
         WHERE ${VENDA_SQL} AND o.createdAt >= :inicio AND o.createdAt < :fim GROUP BY dia ORDER BY dia`,
        recorte,
      ).then(([l]) => l),
      sequelize.query(
        `SELECT p.id, p.name AS nome, SUM(i.quantity) AS unidades, SUM(i.subtotal) AS valor
         FROM order_items i JOIN orders o ON o.id = i.orderId JOIN products p ON p.id = i.productId
         WHERE ${VENDA_SQL} AND o.createdAt >= :inicio AND o.createdAt < :fim
         GROUP BY p.id, p.name ORDER BY valor DESC LIMIT 5`,
        recorte,
      ).then(([l]) => l),
      sequelize.query(
        `SELECT COALESCE(o.paymentMethod, 'desconhecida') AS forma, COUNT(*) AS pedidos, SUM(${VALOR_SQL}) AS valor
         FROM orders o WHERE ${VENDA_SQL} AND o.createdAt >= :inicio AND o.createdAt < :fim
         GROUP BY forma ORDER BY valor DESC`,
        recorte,
      ).then(([l]) => l),
      sequelize.query(
        `SELECT
           SUM(o.paymentStatus = 'completed' AND o.status = 'processing') AS aSeparar,
           SUM(o.status = 'ready_for_pickup') AS prontosParaRetirada,
           SUM(o.paymentStatus = 'pending' AND o.status = 'pending') AS aguardandoPagamento
         FROM orders o`,
      ).then(([[l]]) => l),
      Product.findAll({ where: whereParaRepor(), attributes: ['id', 'name', 'stock', 'sku', 'minStock'], order: [['stock', 'ASC'], ['name', 'ASC']], limit: 8 }),
      Product.count({ where: whereParaRepor() }),
    ]);

    res.json({
      dias,
      hoje: diaAtual,
      ontem: diaAnterior,
      periodo: { ...periodo, ticketMedio: periodo.pedidos ? centavos(periodo.valor / periodo.pedidos) : 0 },
      periodoAnterior,
      vendasPorDia: preencherDias(porDia, inicio, dias),
      topProdutos: top.map((t) => ({ id: t.id, nome: t.nome, unidades: Number(t.unidades) || 0, valor: centavos(t.valor) })),
      formasDePagamento: formas.map((f) => ({ forma: f.forma, pedidos: Number(f.pedidos) || 0, valor: centavos(f.valor) })),
      acao: {
        aSeparar: Number(acao?.aSeparar) || 0,
        prontosParaRetirada: Number(acao?.prontosParaRetirada) || 0,
        aguardandoPagamento: Number(acao?.aguardandoPagamento) || 0,
      },
      estoqueBaixo: { padrao: ESTOQUE_MINIMO_PADRAO, total: totalBaixo, produtos: produtosBaixos },
    });
  } catch (error) {
    logger.error('Erro no painel:', error);
    res.status(500).json({ message: 'Não foi possível montar o painel.' });
  }
};

exports._preencherDias = preencherDias;
exports._inicioDoDiaLocal = inicioDoDiaLocal;

/** Primeiro dia (Brasilia, em UTC) do mes `meses` atras do mes de `agora`. */
function inicioDoMesLocal(meses, agora = new Date()) {
  const local = new Date(agora.getTime() - FUSO_HORAS * 3600e3);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - meses, 1, FUSO_HORAS));
}

/** Serie mensal ou anual completa, com zero onde nao houve venda. */
function preencherPeriodos(linhas, agrupar, primeiro, agora = new Date()) {
  const porPeriodo = new Map(linhas.map((l) => [String(l.periodo), l]));
  const local = new Date(agora.getTime() - FUSO_HORAS * 3600e3);
  const chaves = [];
  if (agrupar === 'ano') {
    const ate = local.getUTCFullYear();
    for (let a = Math.min(Number(primeiro) || ate, ate); a <= ate; a += 1) chaves.push(String(a));
  } else {
    for (let m = 11; m >= 0; m -= 1) {
      const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - m, 1));
      chaves.push(d.toISOString().slice(0, 7));
    }
  }
  return chaves.map((periodo) => {
    const l = porPeriodo.get(periodo);
    return { periodo, valor: centavos(l?.valor), pedidos: Number(l?.pedidos) || 0 };
  });
}

/**
 * GET /api/reports/relatorio?agrupar=mes|ano — vendas por mes (ultimos 12)
 * ou por ano (desde a primeira venda), com os mais vendidos e os clientes
 * que mais compraram no mesmo recorte.
 *
 * Substitui /dashboard, /sales, /top-products e /customers, que somavam o
 * total cheio (sem o desconto do PIX que o cliente de fato pagou), agrupavam
 * o mes em UTC e misturavam recortes: "receita" de sempre ao lado de
 * produtos e clientes de outro periodo.
 */
exports.getRelatorio = async (req, res) => {
  try {
    const agrupar = req.query.agrupar === 'ano' ? 'ano' : 'mes';
    const formato = agrupar === 'ano' ? '%Y' : '%Y-%m';
    const PERIODO_SQL = `DATE_FORMAT(DATE_SUB(o.createdAt, INTERVAL ${FUSO_HORAS} HOUR), '${formato}')`;
    const inicio = agrupar === 'ano' ? new Date(0) : inicioDoMesLocal(11);
    const fim = new Date(inicioDoDiaLocal().getTime() + 86400e3);
    const recorte = { replacements: { inicio, fim } };
    const NO_RECORTE = 'o.createdAt >= :inicio AND o.createdAt < :fim';

    const [serie, totais, top, clientes, porStatus] = await Promise.all([
      sequelize.query(
        `SELECT ${PERIODO_SQL} AS periodo, COUNT(*) AS pedidos, SUM(${VALOR_SQL}) AS valor FROM orders o
         WHERE ${VENDA_SQL} AND ${NO_RECORTE} GROUP BY periodo ORDER BY periodo`,
        recorte,
      ).then(([l]) => l),
      somaVendas(inicio, fim),
      sequelize.query(
        `SELECT p.id, p.name AS nome, SUM(i.quantity) AS unidades, SUM(i.subtotal) AS valor
         FROM order_items i JOIN orders o ON o.id = i.orderId JOIN products p ON p.id = i.productId
         WHERE ${VENDA_SQL} AND ${NO_RECORTE}
         GROUP BY p.id, p.name ORDER BY valor DESC LIMIT 10`,
        recorte,
      ).then(([l]) => l),
      sequelize.query(
        `SELECT u.id, u.name AS nome, u.email, COUNT(*) AS pedidos, SUM(${VALOR_SQL}) AS valor
         FROM orders o JOIN users u ON u.id = o.userId
         WHERE ${VENDA_SQL} AND ${NO_RECORTE}
         GROUP BY u.id, u.name, u.email ORDER BY valor DESC LIMIT 10`,
        recorte,
      ).then(([l]) => l),
      // Todos os pedidos do recorte, pagos ou nao: mostra quantos ficam pelo
      // caminho (aguardando pagamento, cancelados).
      sequelize.query(
        `SELECT o.status, COUNT(*) AS pedidos FROM orders o WHERE ${NO_RECORTE} GROUP BY o.status ORDER BY pedidos DESC`,
        recorte,
      ).then(([l]) => l),
    ]);

    res.json({
      agrupar,
      serie: preencherPeriodos(serie, agrupar, serie[0]?.periodo),
      totais: { ...totais, ticketMedio: totais.pedidos ? centavos(totais.valor / totais.pedidos) : 0 },
      topProdutos: top.map((t) => ({ id: t.id, nome: t.nome, unidades: Number(t.unidades) || 0, valor: centavos(t.valor) })),
      topClientes: clientes.map((c) => ({ id: c.id, nome: c.nome, email: c.email, pedidos: Number(c.pedidos) || 0, valor: centavos(c.valor) })),
      porStatus: porStatus.map((l) => ({ status: l.status, pedidos: Number(l.pedidos) || 0 })),
    });
  } catch (error) {
    logger.error('Erro no relatório:', error);
    res.status(500).json({ message: 'Não foi possível montar o relatório.' });
  }
};

exports._preencherPeriodos = preencherPeriodos;
