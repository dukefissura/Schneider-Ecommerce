const { Op, literal } = require('sequelize');
const { Product, StoreSetting, User } = require('../models');
const EmailService = require('./EmailService');

/**
 * Estoque baixo: o produto chega no seu mínimo (`products.minStock`) ou, sem
 * mínimo definido, em ESTOQUE_MINIMO_PADRAO. Antes o "baixo" era 1–5 fixo
 * para tudo — cimento vendido em dezenas e uma torneira vendida por unidade
 * tinham o mesmo alarme.
 */
const ESTOQUE_MINIMO_PADRAO = 5;

const LIMITE_SQL = `COALESCE(\`Product\`.\`minStock\`, ${ESTOQUE_MINIMO_PADRAO})`;

/** Condição Sequelize: produto ativo no limite ou abaixo dele (inclui zerado). */
const whereParaRepor = () => ({
  active: true,
  [Op.and]: [literal(`\`Product\`.\`stock\` <= ${LIMITE_SQL}`)],
});

const limiteDe = (produto) => (produto.minStock ?? ESTOQUE_MINIMO_PADRAO);

async function listarParaRepor(limit) {
  return Product.findAll({
    where: whereParaRepor(),
    attributes: ['id', 'name', 'sku', 'stock', 'minStock'],
    order: [['stock', 'ASC'], ['name', 'ASC']],
    ...(limit ? { limit } : {}),
  });
}

const CHAVE_ULTIMO_ALERTA = 'alerta_estoque_ultimo_envio';
const FUSO_HORAS = 3;
const HORA_DO_ALERTA = 8; // horario de Brasilia

/**
 * E-mail diário aos administradores com o que precisa ser reposto. Roda a
 * cada poucas horas, mas só envia uma vez por dia (a data do último envio
 * fica em store_settings, então sobrevive a reinício) e só depois das 8h.
 *
 * Com mais de uma réplica, duas poderiam enviar no mesmo minuto; a loja roda
 * uma só (Railway), e o pior caso é um e-mail repetido.
 */
async function enviarAlertaDiario(agora = new Date()) {
  const local = new Date(agora.getTime() - FUSO_HORAS * 3600e3);
  if (local.getUTCHours() < HORA_DO_ALERTA) return { enviado: false, motivo: 'cedo' };
  const hoje = local.toISOString().slice(0, 10);

  const [registro] = await StoreSetting.findOrCreate({ where: { key: CHAVE_ULTIMO_ALERTA }, defaults: { value: '' } });
  if (registro.value === hoje) return { enviado: false, motivo: 'ja-enviado' };

  const produtos = await listarParaRepor();
  // Marca o dia mesmo sem nada a repor: não precisa consultar de novo hoje.
  await registro.update({ value: hoje });
  if (produtos.length === 0) return { enviado: false, motivo: 'nada-a-repor' };

  const admins = await User.findAll({ where: { role: 'admin' }, attributes: ['email', 'name'] });
  const destinos = admins.map((a) => a.email).filter((e) => e && !/@invalido\.local$/.test(e));
  if (destinos.length === 0) return { enviado: false, motivo: 'sem-admin' };

  await EmailService.sendLowStockAlert(destinos, produtos.map((p) => ({
    nome: p.name, sku: p.sku, estoque: p.stock, minimo: limiteDe(p),
  })));
  return { enviado: true, produtos: produtos.length, destinos: destinos.length };
}

module.exports = { ESTOQUE_MINIMO_PADRAO, whereParaRepor, limiteDe, listarParaRepor, enviarAlertaDiario };
