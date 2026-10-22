const { Order, OrderItem, User, Product, sequelize } = require('../models');
const Sequelize = require('sequelize');

/* Venda = pedido PAGO e nao cancelado. Os relatorios antigos somavam todo
   pedido que nao tivesse pagamento "failed" — inclusive os que ainda
   esperavam pagamento (e os que expiraram sem nunca serem pagos). */
const VENDA = { paymentStatus: 'completed', status: { [Sequelize.Op.ne]: 'cancelled' } };
const VENDA_SQL = "o.paymentStatus = 'completed' AND o.status <> 'cancelled'";
// O que entrou no caixa: com PIX ha desconto, entao o cobrado e menor que o total.
const VALOR_SQL = 'COALESCE(o.amountCharged, o.totalPrice)';
// Datas sao gravadas em UTC; a loja vive em Brasilia (UTC-3, sem horario de
// verao desde 2019). Sem o ajuste, venda das 21h entrava no dia seguinte.
const FUSO_HORAS = 3;
const DIA_LOCAL_SQL = `DATE(DATE_SUB(o.createdAt, INTERVAL ${FUSO_HORAS} HOUR))`;
const LIMITE_ESTOQUE_BAIXO = 5;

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
    const estoqueBaixo = { active: true, stock: { [Sequelize.Op.lte]: LIMITE_ESTOQUE_BAIXO } };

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
      Product.findAll({ where: estoqueBaixo, attributes: ['id', 'name', 'stock', 'sku'], order: [['stock', 'ASC'], ['name', 'ASC']], limit: 8 }),
      Product.count({ where: estoqueBaixo }),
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
      estoqueBaixo: { limite: LIMITE_ESTOQUE_BAIXO, total: totalBaixo, produtos: produtosBaixos },
    });
  } catch (error) {
    console.error('Erro no painel:', error);
    res.status(500).json({ message: 'Não foi possível montar o painel.' });
  }
};

exports._preencherDias = preencherDias;
exports._inicioDoDiaLocal = inicioDoDiaLocal;

exports.getDashboardStats = async (req, res) => {
  try {
    // Total orders
    const totalOrders = await Order.count();

    // Total revenue (exclude failed/cancelled)
    const totalRevenue = await Order.sum('totalPrice', { where: VENDA });

    // Total customers
    const totalCustomers = await User.count({
      where: { role: 'customer' },
    });

    // Total products
    const totalProducts = await Product.count();

    // Orders by status
    const ordersByStatus = await Order.findAll({
      attributes: [
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count'],
      ],
      group: ['status'],
      raw: true,
    });

    res.json({
      totalOrders,
      totalRevenue: totalRevenue || 0,
      totalCustomers,
      totalProducts,
      ordersByStatus,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'daily' } = req.query;

    let dateFormat;
    if (groupBy === 'daily') dateFormat = '%Y-%m-%d';
    else if (groupBy === 'monthly') dateFormat = '%Y-%m';
    else dateFormat = '%Y';

    const report = await Order.findAll({
      attributes: [
        [Sequelize.fn('DATE_FORMAT', Sequelize.col('createdAt'), dateFormat), 'date'],
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'totalOrders'],
        [Sequelize.fn('SUM', Sequelize.col('totalPrice')), 'totalRevenue'],
      ],
      where: {
        ...VENDA,
        ...(startDate && endDate && {
          createdAt: {
            [Sequelize.Op.between]: [new Date(startDate), new Date(endDate)],
          },
        }),
      },
      group: [Sequelize.fn('DATE_FORMAT', Sequelize.col('createdAt'), dateFormat)],
      order: [[Sequelize.fn('DATE_FORMAT', Sequelize.col('createdAt'), dateFormat), 'ASC']],
      subQuery: false,
    });

    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getTopProducts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const topProducts = await OrderItem.findAll({
      attributes: [
        'productId',
        // Unidades vendidas, nao linhas de pedido (COUNT contava 1 para quem
        // comprou 10), e so de pedido pago.
        [Sequelize.fn('SUM', Sequelize.col('OrderItem.quantity')), 'totalSold'],
        [Sequelize.fn('SUM', Sequelize.col('OrderItem.subtotal')), 'revenue'],
      ],
      include: [
        { model: Product, attributes: ['id', 'name', 'price'] },
        { model: Order, attributes: [], where: VENDA, required: true },
      ],
      group: ['OrderItem.productId', 'Product.id'],
      order: [[Sequelize.fn('SUM', Sequelize.col('OrderItem.subtotal')), 'DESC']],
      limit: parseInt(limit),
      subQuery: false,
    });

    res.json(topProducts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getCustomersReport = async (req, res) => {
  try {
    const rawPage = Math.max(1, parseInt(req.query.page) || 1);
    const rawLimit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (rawPage - 1) * rawLimit;

    const customers = await User.findAll({
      attributes: [
        'id',
        'name',
        'email',
        [Sequelize.fn('COUNT', Sequelize.col('Orders.id')), 'totalOrders'],
        [Sequelize.fn('SUM', Sequelize.col('Orders.totalPrice')), 'totalSpent'],
      ],
      include: [
        {
          model: Order,
          attributes: [],
          where: VENDA,
          required: false,
        },
      ],
      where: { role: 'customer' },
      group: ['User.id'],
      raw: true,
      subQuery: false,
      limit: rawLimit,
      offset,
      order: [[Sequelize.fn('SUM', Sequelize.col('Orders.totalPrice')), 'DESC']],
    });

    res.json(customers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};
