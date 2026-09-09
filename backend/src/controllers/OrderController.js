const { Order, OrderItem, Product, User, Coupon, ShippingMethod, ShippingSetting, StockMovement } = require('../models');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');
const EmailService = require('../services/EmailService');
const { restoreOrderInventory } = require('../services/OrderService');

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

  const price = parseFloat(method.price);

  /* Frete gratis acima do limite configurado.
     Sem limite configurado NAO ha frete gratis — nada de default implicito:
     o antigo `|| '299'` era um numero que ninguem escolheu e que o pedido
     nunca honrava. Enquanto a linha estiver vazia este bloco fica inerte. */
  const setting = await ShippingSetting.findOne({
    where: { key: 'free_shipping_threshold' },
    transaction,
  });
  const threshold = parseFloat(setting && setting.value);
  if (Number.isFinite(threshold) && threshold > 0 && cartSubtotal >= threshold) {
    return { ok: true, cost: 0, label: `${method.name} (frete grátis)`, methodId: method.id };
  }

  return {
    ok: true,
    cost: Number.isFinite(price) && price > 0 ? price : 0,
    label: method.name,
    methodId: method.id,
  };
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
          couponDiscount = validatedCoupon.discountType === 'percentage'
            ? round2((totalPrice * parseFloat(validatedCoupon.discountValue)) / 100)
            : round2(validatedCoupon.discountValue);
          couponDiscount = Math.min(couponDiscount, totalPrice);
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
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const rawPage = parseInt(req.query.page) || 1;
    const rawLimit = parseInt(req.query.limit) || 10;
    const page = Math.max(1, rawPage);
    const limit = Math.min(100, Math.max(1, rawLimit));
    const offset = (page - 1) * limit;

    const orders = await Order.findAndCountAll({
      where: { userId },
      include: [
        {
          model: OrderItem,
          include: [{ model: Product }],
        },
      ],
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
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const rawPage = parseInt(req.query.page) || 1;
    const rawLimit = parseInt(req.query.limit) || 10;
    const { status } = req.query;
    const page = Math.max(1, rawPage);
    const limit = Math.min(100, Math.max(1, rawLimit));
    const offset = (page - 1) * limit;

    let where = {};
    if (status) where.status = status;

    const orders = await Order.findAndCountAll({
      where,
      include: [
        {
          model: User,
          attributes: ['id', 'name', 'email'],
        },
        {
          model: OrderItem,
          include: [{ model: Product }],
        },
      ],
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
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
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

    res.json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, trackingNumber, carrier, estimatedDelivery } = req.body;

    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status inválido. Use: ${validStatuses.join(', ')}` });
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
    order.status = status;
    await order.save();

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
            console.log(`✓ Email de envio disparado para ${user.email}`);
          } else if (status === 'delivered') {
            await EmailService.sendDeliveryNotification(order, user.email, user.name);
            console.log(`✓ Email de entrega disparado para ${user.email}`);
          } else if (status === 'cancelled') {
            await EmailService.sendOrderCancellation(order, user.email, user.name);
            console.log(`✓ Email de cancelamento disparado para ${user.email}`);
          }
        } catch (emailErr) {
          console.error('[EMAIL_FAILURE] Status update email failed:', emailErr.message);
        }
      });
    }

    res.json({
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    console.error(error);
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
      return res.status(400).json({ message: 'Can only cancel pending orders' });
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
    console.error(error);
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
    console.error(error);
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
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
