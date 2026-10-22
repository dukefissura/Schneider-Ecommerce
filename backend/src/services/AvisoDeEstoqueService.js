const crypto = require('node:crypto');
const { Op } = require('sequelize');
const logger = require('../utils/logger');

const models = () => require('../models');

/**
 * Inscreve o e-mail para o aviso do produto. Idempotente: pedir de novo não
 * duplica nem gera erro (e não revela se o e-mail já estava inscrito).
 * Só aceita produto ativo e sem estoque — com estoque não há o que avisar.
 * O token de cancelamento volta só para quem criou o pedido: repetir o
 * e-mail de outra pessoa não dá o poder de cancelar o aviso dela.
 *
 * @returns {Promise<{status: 'inscrito'|'tem-estoque'|'nao-encontrado', token?: string}>}
 */
async function inscrever(productId, email) {
  const { Product, AvisoDeEstoque } = models();
  const produto = await Product.findByPk(productId, { attributes: ['id', 'stock', 'active'] });
  if (!produto || !produto.active) return { status: 'nao-encontrado' };
  if (produto.stock > 0) return { status: 'tem-estoque' };
  const [pedido, criado] = await AvisoDeEstoque.findOrCreate({
    where: { productId: produto.id, email },
    defaults: { token: crypto.randomBytes(24).toString('hex') },
  });
  return { status: 'inscrito', ...(criado && { token: pedido.token }) };
}

/** Cancela pelo token. @returns {Promise<boolean>} se havia o pedido */
async function cancelar(token) {
  const { AvisoDeEstoque } = models();
  return (await AvisoDeEstoque.destroy({ where: { token } })) > 0;
}

/**
 * Manda o aviso a quem pediu e apaga os pedidos — cada e-mail recebe uma
 * vez. Quem falhou no envio fica para a próxima volta do estoque.
 */
async function avisar(productId) {
  const { Product, AvisoDeEstoque } = models();
  const produto = await Product.findByPk(productId);
  if (!produto || !produto.active || produto.stock <= 0) return 0;
  const pedidos = await AvisoDeEstoque.findAll({ where: { productId } });
  const EmailService = require('./EmailService');
  let enviados = 0;
  for (const pedido of pedidos) {
    try {
      await EmailService.sendAvisoDeEstoque(pedido.email, produto);
      await pedido.destroy();
      enviados += 1;
    } catch (err) {
      logger.error('Aviso de estoque não enviado', { productId, erro: err });
    }
  }
  if (enviados) logger.info('Avisos de volta ao estoque enviados', { productId, enviados });
  return enviados;
}

/**
 * Hook do Product: o estoque passou de zero para positivo. Roda depois do
 * commit (um rollback não pode avisar de estoque que não entrou) e fora da
 * requisição — o admin não espera os e-mails.
 */
function aoMudarEstoque(produto, options = {}) {
  const antes = Number(produto.previous('stock'));
  const agora = Number(produto.stock);
  if (!produto.changed('stock') || !(antes <= 0 && agora > 0)) return;
  const disparar = () => setImmediate(() => avisar(produto.id).catch((err) => logger.error('Falha nos avisos de estoque', err)));
  if (options.transaction) options.transaction.afterCommit(disparar);
  else disparar();
}

/** Pedido sem resposta há mais de 6 meses sai do banco (LGPD: prazo definido). */
async function purgarAntigos(meses = 6) {
  const { AvisoDeEstoque } = models();
  const limite = new Date();
  limite.setMonth(limite.getMonth() - meses);
  return AvisoDeEstoque.destroy({ where: { createdAt: { [Op.lt]: limite } } });
}

module.exports = { inscrever, cancelar, avisar, aoMudarEstoque, purgarAntigos };
