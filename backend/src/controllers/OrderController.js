const { Order, OrderItem, Product, User, Coupon, ShippingMethod, StockMovement } = require('../models');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');
const EmailService = require('../services/EmailService');
const { restoreOrderInventory } = require('../services/OrderService');
const { custoDoMetodo, lerLimiteFreteGratis } = require('../services/ShippingService');
const { descontoDoCupom } = require('../services/CouponService');
const { escapeLikeString } = require('../utils/validators');
const logger = require('../utils/logger');

/**
 * Arredonda ao centavo.
 *
 * Campos monetarios sao DECIMAL(10,2), mas o Sequelize devolve DECIMAL como
 * STRING no MySQL — qualquer aritmetica os coage para float. Sem arredondar a
 * cada passo, o somatorio acumula erro binario e o subtotal gravado no pedido
 * pode divergir em centavos da soma dos order_items.
 */
const round2 = (value) => Math.round((parseFloat(value) || 0) * 100) / 100;

/**
 * Resolve o custo de frete SEMPRE no servidor, a partir do ShippingMethod
 * persistido. O valor enviado pelo cliente e ignorado por completo: aceita-lo
 * permitiria enviar um frete negativo e reduzir (ou zerar) o total do pedido,
 * que e exatamente o valor cobrado no Mercado Pago.
 *
 * O limite de frete gratis tambem e aplicado aqui. Ele existia apenas no
 * preview publico (POST /api/shipping/calculate) — que, alem disso, nao e
 * chamado por nenhuma tela. O pedido cobrava o preco cheio do metodo
 * escolhido enquanto a loja anunciava frete gratis acima de um valor.
 *
 * @param {string|number} shippingMethod id do metodo, ou 'pickup'
 * @param {number} cartSubtotal valor dos itens ANTES do cupom — e ele que
 *        decide se o pedido passa do limite de frete gratis
 * @returns {{ ok: true, cost: number, label: string, methodId: number|null }}
 *        | {{ ok: false, message: string }}
 */
async function resolveShipping(shippingMethod, cartSubtotal, transaction) {
  // Retirada na loja: sem frete.
  if (!shippingMethod || shippingMethod === 'pickup') {
    return { ok: true, cost: 0, label: 'pickup', methodId: null };
  }

  const methodId = parseInt(shippingMethod, 10);
  if (Number.isNaN(methodId)) {
    return { ok: false, message: 'Método de entrega inválido.' };
  }

  const method = await ShippingMethod.findOne({
    where: { id: methodId, isActive: true },
    transaction,
  });
  if (!method) {
    return { ok: false, message: 'Método de entrega inválido ou indisponível.' };
  }

  /* Frete gratis acima do limite configurado. Sem limite configurado NAO ha
     frete gratis — nada de default implicito: o antigo `|| '299'` era um
     numero que ninguem escolheu. A regra mora no ShippingService porque a
     estimativa exibida antes do checkout precisa dar o mesmo valor. */
  const limite = await lerLimiteFreteGratis(transaction);
  const { cost, label } = custoDoMetodo(method, cartSubtotal, limite);
  return { ok: true, cost, label, methodId: method.id };
}

exports.createOrder = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    // `shippingCost` NAO e lido do corpo — vem do ShippingMethod (ver resolveShipping).
    const { items, shippingAddress, shippingMethod, couponId } = req.body;
    const userId = req.user.id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Cart cannot be empty' });
    }

    // Validate items format
    for (const item of items) {
      const qty = parseInt(item.quantity);
      if (!item.productId || !Number.isInteger(qty) || qty < 1) {
        await transaction.rollback();
        return res.status(400).json({ message: 'Item inválido no carrinho' });
      }
    }

    let totalPrice = 0;
    const orderItems = [];

    // Validate stock and calculate total using SERVER-SIDE prices.
    // The LOCK.UPDATE is acquired before the stock check AND the decrement happens
    // immediately after, preventing race conditions between concurrent orders.
    for (const item of items) {
      const qty = parseInt(item.quantity);
      const product = await Product.findByPk(item.productId, { 
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      
      if (!product || !product.active) {
        await transaction.rollback();
        return res.status(404).json({ message: `Produto ${item.productId} não encontrado` });
      }

      if (product.stock < qty) {
        await transaction.rollback();
        return res.status(400).json({ message: `Estoque insuficiente para ${product.name}` });
      }

      // Decrement immediately while we still hold the exclusive row lock.
      // The WHERE stock >= qty acts as a DB-level safety net against negative values.
      const [affectedRows] = await Product.decrement('stock', {
        by: qty,
        where: { id: product.id, stock: { [Op.gte]: qty } },
        transaction,
      });
      if (affectedRows === 0) {
        await transaction.rollback();
        return res.status(400).json({ message: `Estoque insuficiente para ${product.name}` });
      }

      const unitPrice = round2(product.price);
      const lineTotal = round2(unitPrice * qty);
      totalPrice = round2(totalPrice + lineTotal);
      orderItems.push({
        productId: item.productId,
        quantity: qty,
        price: unitPrice,
        subtotal: lineTotal,
      });
    }

    // Apply coupon discount (validate again server-side)
    let couponDiscount = 0;
    let validatedCoupon = null;
    if (couponId) {
      validatedCoupon = await Coupon.findByPk(couponId, { transaction, lock: transaction.LOCK.UPDATE });
      if (validatedCoupon && validatedCoupon.isActive) {
        const now = new Date();
        const usageOk = !validatedCoupon.maxUses || validatedCoupon.currentUses < validatedCoupon.maxUses;
        const dateOk = now >= validatedCoupon.validFrom && now <= validatedCoupon.validUntil;
        const minOk = totalPrice >= round2(validatedCoupon.minOrderValue);
        if (usageOk && dateOk && minOk) {
          couponDiscount = descontoDoCupom(validatedCoupon, totalPrice);
          validatedCoupon.currentUses += 1;
          await validatedCoupon.save({ transaction });
        }
      }
    }

    // Frete resolvido no servidor a partir do metodo escolhido. O subtotal
    // vai junto porque e ele que decide o frete gratis (o desconto do cupom
    // nao conta para atingir o limite).
    const shippingResult = await resolveShipping(shippingMethod, totalPrice, transaction);
    if (!shippingResult.ok) {
      await transaction.rollback();
      return res.status(400).json({ message: shippingResult.message });
    }
    const shipping = shippingResult.cost;

    const subtotalAfterDiscount = Math.max(0, round2(totalPrice - couponDiscount));
    const finalTotal = round2(subtotalAfterDiscount + round2(shipping));

    // Create order
    const orderNumber = `ORD-${Date.now()}`;
    const order = await Order.create({
      userId,
      orderNumber,
      subtotal: totalPrice,
      discount: couponDiscount,
      shippingCost: shipping,
      shippingMethod: shippingResult.label,
      shippingMethodId: shippingResult.methodId,
      couponId: validatedCoupon && couponDiscount > 0 ? validatedCoupon.id : null,
      totalPrice: finalTotal,
      shippingAddress,
      status: 'pending',
      paymentStatus: 'pending',
    }, { transaction });

    // Create order items (stock already decremented in validation loop above)
    for (const item of orderItems) {
      await OrderItem.create({ orderId: order.id, ...item }, { transaction });

      /* Registra a baixa no livro de movimentacao. Antes so os ajustes manuais
         do admin apareciam ali: as vendas — que sao a maior parte da saida de
         estoque — eram invisiveis, e o relatorio de movimentacao nunca fechava
         com o estoque real.

         'out' e nao um tipo novo: o ENUM do model tem ('in','out','adjustment')
         e a tela ja renderiza 'out' como "Saida". */
      await StockMovement.create({
        productId: item.productId,
        type: 'out',
        quantity: item.quantity,
        reason: `Venda — pedido ${orderNumber}`,
        userId,
      }, { transaction });
    }

    await transaction.commit();

    const orderWithItems = await Order.findByPk(order.id, {
      include: [
        { model: OrderItem, include: [{ model: Product }] },
        { model: User, attributes: ['id', 'name', 'email'] },
      ],
    });

    res.status(201).json({
      message: 'Order created successfully',
      order: orderWithItems,
    });
  } catch (error) {
    await transaction.rollback();
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * Campos do pedido que so a loja ve. `notes` e o campo "Notas internas" do
 * admin: ia junto na resposta de GET /orders/:id e /my-orders, e qualquer
 * anotacao sobre o cliente chegava ao proprio cliente pela API.
 */
const CAMPOS_INTERNOS = ['notes'];

const STATUS_VALIDOS = ['pending', 'processing', 'ready_for_pickup', 'shipped', 'delivered', 'cancelled'];

exports.getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const rawPage = parseInt(req.query.page) || 1;
    const rawLimit = parseInt(req.query.limit) || 10;
    const page = Math.max(1, rawPage);
    const limit = Math.min(100, Math.max(1, rawLimit));
    const offset = (page - 1) * limit;

    // Filtro opcional por status (abas de Meus pedidos); valor fora da lista
    // e ignorado em vez de virar consulta vazia.
    const where = { userId };
    if (STATUS_VALIDOS.includes(req.query.status)) where.status = req.query.status;

    const orders = await Order.findAndCountAll({
      where,
      attributes: { exclude: CAMPOS_INTERNOS },
      include: [
        {
          model: OrderItem,
          include: [{ model: Product }],
        },
      ],
      // Sem distinct o count soma as linhas do JOIN com os itens e a
      // paginacao mostra paginas a mais.
      distinct: true,
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    res.json({
      total: orders.count,
      pages: Math.ceil(orders.count / limit),
      currentPage: page,
      data: orders.rows,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * Lista do admin, paginada e filtrada no servidor. A tela pedia sem limite e
 * recebia so os 10 mais recentes (o padrao): busca e filtro trabalhavam
 * sobre esses 10, e pedido mais antigo nao aparecia de jeito nenhum.
 *
 * Filtros: status, paymentStatus, q (numero do pedido, nome ou e-mail).
 * Devolve tambem a contagem por status para as abas de filtro rapido.
 */
exports.getAllOrders = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const { status, paymentStatus } = req.query;
    const q = String(req.query.q || '').trim().slice(0, 80);

    const where = {};
    if (STATUS_VALIDOS.includes(status)) where.status = status;
    if (['pending', 'completed', 'failed'].includes(paymentStatus)) where.paymentStatus = paymentStatus;
    if (q) {
      const termo = `%${escapeLikeString(q)}%`;
      where[Op.or] = [
        { orderNumber: { [Op.like]: termo } },
        { '$User.name$': { [Op.like]: termo } },
        { '$User.email$': { [Op.like]: termo } },
      ];
      if (/^\d+$/.test(q)) where[Op.or].push({ id: parseInt(q, 10) });
    }

    const [orders, porStatus] = await Promise.all([
      Order.findAndCountAll({
        where,
        include: [
          { model: User, attributes: ['id', 'name', 'email'] },
          { model: OrderItem, include: [{ model: Product }] },
        ],
        distinct: true,
        subQuery: false,
        limit,
        offset,
        order: [['createdAt', 'DESC']],
      }),
      Order.count({ group: ['status'] }),
    ]);

    const contagem = Object.fromEntries(STATUS_VALIDOS.map((s) => [s, 0]));
    (porStatus || []).forEach((linha) => { if (linha.status in contagem) contagem[linha.status] = Number(linha.count) || 0; });

    res.json({
      total: orders.count,
      pages: Math.ceil(orders.count / limit),
      currentPage: page,
      data: orders.rows,
      porStatus: contagem,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.' });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [
        { model: User, attributes: ['id', 'name', 'email'] },
        { model: OrderItem, include: [{ model: Product }] },
      ],
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if user is admin or owner (null userId always denies non-admin)
    if (req.user.role !== 'admin' && (order.userId == null || order.userId !== req.user.id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'admin') return res.json(order);
    const publico = order.toJSON();
    CAMPOS_INTERNOS.forEach((campo) => delete publico[campo]);
    res.json(publico);
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, trackingNumber, carrier, estimatedDelivery } = req.body;

    if (!status || !STATUS_VALIDOS.includes(status)) {
      return res.status(400).json({ message: `Status inválido. Use: ${STATUS_VALIDOS.join(', ')}` });
    }

    const order = await Order.findByPk(id, {
      include: [
        { model: User, attributes: ['id', 'name', 'email'] },
        { model: OrderItem, include: [{ model: Product }] },
      ],
    });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const previousStatus = order.status;

    // Cancelado nao reabre: o estoque ja voltou ao catalogo no cancelamento,
    // e reabrir venderia de novo o que pode ter sido vendido a outro cliente.
    if (previousStatus === 'cancelled' && status !== 'cancelled') {
      return res.status(400).json({ message: 'Pedido cancelado não pode ser reaberto. Crie um pedido novo.' });
    }

    order.status = status;
    // O codigo informado ao marcar "enviado" ia so no e-mail: a pagina do
    // pedido le `trackingCode` e mostrava o pedido sem rastreio.
    if (trackingNumber) order.trackingCode = String(trackingNumber).trim().slice(0, 100);

    if (status === 'cancelled' && previousStatus !== 'cancelled') {
      // O estoque e reservado na criacao do pedido. O cancelamento pelo
      // cliente e a expiracao ja devolviam; o cancelamento pela loja deixava
      // o produto preso, fora do catalogo, para sempre.
      const transaction = await sequelize.transaction();
      try {
        await restoreOrderInventory(order, transaction, 'Cancelamento pela loja');
        await order.save({ transaction });
        await transaction.commit();
      } catch (e) {
        await transaction.rollback();
        throw e;
      }
    } else {
      await order.save();
    }

    // Enviar email ao cliente conforme status
    const user = order.User;
    if (user && user.email && status !== previousStatus) {
      setImmediate(async () => {
        try {
          if (status === 'shipped') {
            const trackingInfo = {
              trackingNumber: trackingNumber || null,
              carrier: carrier || null,
              estimatedDelivery: estimatedDelivery || null,
            };
            await EmailService.sendShippingNotification(order, user.email, user.name, trackingInfo);
            logger.info(`✓ Email de envio disparado para ${user.email}`);
          } else if (status === 'ready_for_pickup') {
            const { StoreSetting } = require('../models');
            const linha = await StoreSetting.findOne({ where: { key: 'store_address' } });
            const endereco = (linha && linha.value) || 'Rua Cabo Luís Quevedo, 4475 — Uruguaiana, RS';
            await EmailService.sendReadyForPickup(order, user.email, user.name, endereco);
          } else if (status === 'delivered') {
            await EmailService.sendDeliveryNotification(order, user.email, user.name);
            logger.info(`✓ Email de entrega disparado para ${user.email}`);
          } else if (status === 'cancelled') {
            await EmailService.sendOrderCancellation(order, user.email, user.name);
            logger.info(`✓ Email de cancelamento disparado para ${user.email}`);
          }
        } catch (emailErr) {
          logger.error('[EMAIL_FAILURE] Status update email failed:', emailErr.message);
        }
      });
    }

    res.json({
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.cancelOrder = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [{ model: OrderItem }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!order) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check ownership: only admin or the order owner can cancel
    if (req.user.role !== 'admin' && (order.userId == null || Number(order.userId) !== Number(req.user.id))) {
      await transaction.rollback();
      return res.status(403).json({ message: 'Access denied' });
    }

    if (order.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({ message: 'Só pedidos pendentes podem ser cancelados.' });
    }

    // Pedido pago pode continuar "pending" ate a loja separar. Cancelar aqui
    // devolveria o estoque sem estornar o pagamento; o estorno passa pela loja.
    if (order.paymentStatus === 'completed' && req.user.role !== 'admin') {
      await transaction.rollback();
      return res.status(400).json({ message: 'Este pedido já foi pago. Fale com a loja para cancelar e receber o estorno.' });
    }

    // Devolucao de estoque, cupom e registro no livro de movimentacao — mesmo
    // caminho usado pelo expurgo de pedidos abandonados (services/OrderService),
    // para que as duas rotas de cancelamento nao possam divergir.
    await restoreOrderInventory(order, transaction, 'Cancelamento');

    order.status = 'cancelled';
    await order.save({ transaction });

    await transaction.commit();

    res.json({
      message: 'Order cancelled successfully',
      order,
    });
  } catch (error) {
    await transaction.rollback();
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

// Update tracking code + url on an order
exports.updateTracking = async (req, res) => {
  try {
    const { id } = req.params;
    const { trackingCode, trackingUrl, notes } = req.body;
    const order = await Order.findByPk(id);
    if (!order) return res.status(404).json({ message: 'Pedido não encontrado' });
    await order.update({
      trackingCode: trackingCode !== undefined ? trackingCode : order.trackingCode,
      trackingUrl: trackingUrl !== undefined ? trackingUrl : order.trackingUrl,
      notes: notes !== undefined ? notes : order.notes,
    });
    res.json({ message: 'Rastreio atualizado', order });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;
    const allowed = ['pending', 'completed', 'failed'];
    if (!allowed.includes(paymentStatus)) {
      return res.status(400).json({ message: 'Status de pagamento inválido.' });
    }
    const order = await Order.findByPk(id);
    if (!order) return res.status(404).json({ message: 'Pedido não encontrado.' });
    const updates = { paymentStatus };
    if (paymentStatus === 'completed' && order.status === 'pending') {
      updates.status = 'processing';
    }
    await order.update(updates);
    res.json({ message: 'Status de pagamento atualizado.', order });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
