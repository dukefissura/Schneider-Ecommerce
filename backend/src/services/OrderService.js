const { Op } = require('sequelize');
const { Order, OrderItem, Product, Coupon, StockMovement } = require('../models');
const { sequelize } = require('../config/database');
const logger = require('../utils/logger');

/**
 * Devolve ao catalogo tudo o que um pedido reservou: estoque, uso de cupom e
 * o registro no livro de movimentacao.
 *
 * Extraido do `cancelOrder` para que o expurgo de pedidos abandonados use
 * exatamente o mesmo caminho — duas implementacoes da devolucao divergiriam,
 * e a que roda sem ninguem olhando e justamente a do job.
 *
 * Precisa ser chamado DENTRO de uma transacao que ja segura o lock do pedido.
 *
 * @param {object} order pedido com `OrderItems` carregados
 * @param {import('sequelize').Transaction} transaction
 * @param {string} motivo texto gravado no StockMovement
 */
async function restoreOrderInventory(order, transaction, motivo) {
  for (const item of order.OrderItems || []) {
    const product = await Product.findByPk(item.productId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!product) {
      logger.warn(`[OrderService] Produto ${item.productId} não encontrado; estoque não devolvido`);
      continue;
    }

    product.stock += item.quantity;
    await product.save({ transaction });

    // 'in' e nao um tipo novo: o ENUM do model tem ('in','out','adjustment') e
    // a tela de estoque ja renderiza 'in' como "Entrada". Criar um tipo 'sale'
    // exigiria migrar o ENUM e a UI cairia no rotulo generico de "Ajuste".
    await StockMovement.create({
      productId: item.productId,
      type: 'in',
      quantity: item.quantity,
      reason: `${motivo} — pedido ${order.orderNumber}`,
      userId: null,
    }, { transaction });
  }

  // Devolve o uso do cupom — sem isto, cupons de uso limitado se esgotam com
  // pedidos que nunca viraram venda.
  if (order.couponId) {
    const coupon = await Coupon.findByPk(order.couponId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (coupon && coupon.currentUses > 0) {
      coupon.currentUses -= 1;
      await coupon.save({ transaction });
    }
  }
}

/**
 * Cancela pedidos que ficaram pendentes de pagamento alem do prazo.
 *
 * O estoque e decrementado na CRIACAO do pedido (status 'pending'), o que e
 * correto para nao vender o mesmo item duas vezes durante o checkout. Mas so
 * o cancelamento explicito devolvia — um pedido abandonado no checkout
 * segurava o estoque para sempre. Numa ferragem com poucas unidades por SKU,
 * meia duzia de carrinhos abandonados tiram o produto do ar.
 *
 * Cada pedido e processado na propria transacao: um pedido problematico nao
 * pode impedir o expurgo dos demais.
 *
 * @param {{ ttlHours?: number }} opcoes
 * @returns {Promise<number>} quantos pedidos foram cancelados
 */
async function expirePendingOrders({ ttlHours } = {}) {
  const horas = Number(ttlHours ?? process.env.PENDING_ORDER_TTL_HOURS ?? 24);
  if (!Number.isFinite(horas) || horas <= 0) return 0;

  const limite = new Date(Date.now() - horas * 60 * 60 * 1000);

  const candidatos = await Order.findAll({
    where: {
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: { [Op.lt]: limite },
    },
    attributes: ['id'],
    limit: 200, // teto por rodada: nao segurar o banco num acumulo historico
  });

  let cancelados = 0;

  for (const { id } of candidatos) {
    const transaction = await sequelize.transaction();
    try {
      // Recarrega sob lock: entre a listagem e agora o cliente pode ter pago.
      const order = await Order.findByPk(id, {
        include: [{ model: OrderItem }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!order || order.status !== 'pending' || order.paymentStatus !== 'pending') {
        await transaction.rollback();
        continue;
      }

      await restoreOrderInventory(order, transaction, 'Pedido expirado sem pagamento');

      order.status = 'cancelled';
      await order.save({ transaction });

      await transaction.commit();
      cancelados += 1;
    } catch (err) {
      await transaction.rollback();
      logger.error(`[OrderService] Falha ao expirar pedido ${id}:`, err.message);
    }
  }

  return cancelados;
}

module.exports = { restoreOrderInventory, expirePendingOrders };
