const { Order, OrderItem, Product, User } = require('../models');
const { sequelize } = require('../config/database');
const EmailService = require('../services/EmailService');
require('dotenv').config();

// Retry logic for email delivery with exponential backoff
async function sendOrderEmailWithRetry(order, email, name, maxRetries = 3) {
  const delays = [1000, 5000, 15000]; // 1s, 5s, 15s delays for retries
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await EmailService.sendOrderConfirmation(order, email, name);
      return true; // Success
    } catch (err) {
      if (attempt < maxRetries) {
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, delays[attempt - 1]));
      } else {
        // All retries exhausted, log for manual follow-up
        console.error('[EMAIL_FAILURE] Order confirmation failed:', {
          orderId: order.id,
          email: email,
          attempts: attempt,
          error: err.message
        });
        return false;
      }
    }
  }
}

exports.createOrder = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { items, shippingAddress } = req.body;
    const userId = req.user.id;

    if (!items || items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Cart cannot be empty' });
    }

    let totalPrice = 0;
    const orderItems = [];

    // Validate and calculate total (with locking to prevent race conditions)
    for (const item of items) {
      const product = await Product.findByPk(item.productId, { 
        transaction,
        lock: transaction.LOCK.UPDATE // Lock row for update
      });
      
      if (!product) {
        await transaction.rollback();
        return res.status(404).json({ message: `Product ${item.productId} not found` });
      }

      if (product.stock < item.quantity) {
        await transaction.rollback();
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }

      totalPrice += product.price * item.quantity;
      orderItems.push({
        productId: item.productId,
        quantity: item.quantity,
        price: product.price,
        subtotal: product.price * item.quantity,
      });
    }

    // Create order
    const orderNumber = `ORD-${Date.now()}`;
    const order = await Order.create({
      userId,
      orderNumber,
      totalPrice,
      shippingAddress,
      status: 'pending',
      paymentStatus: 'pending',
    }, { transaction });

    // Create order items and update stock atomically
    for (const item of orderItems) {
      await OrderItem.create({
        orderId: order.id,
        ...item,
      }, { transaction });

      // Update product stock within transaction
      const product = await Product.findByPk(item.productId, { transaction });
      product.stock -= item.quantity;
      await product.save({ transaction });
    }

    // Commit transaction
    await transaction.commit();

    const orderWithItems = await Order.findByPk(order.id, {
      include: [{ model: OrderItem, include: [{ model: Product }] }, { model: User }],
    });

    // Send order confirmation email asynchronously (non-blocking)
    const user = orderWithItems.User;
    if (user && user.email) {
      // Use setImmediate para enviar email após resposta ao cliente
      setImmediate(() => {
        sendOrderEmailWithRetry(orderWithItems, user.email, user.name);
      });
    }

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
        { model: User },
        { model: OrderItem, include: [{ model: Product }] },
      ],
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if user is admin or owner
    if (req.user.role !== 'admin' && order.userId !== req.user.id) {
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

    if (order.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({ message: 'Can only cancel pending orders' });
    }

    // Restore stock atomically within the transaction
    for (const item of order.OrderItems) {
      const product = await Product.findByPk(item.productId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!product) {
        console.warn(`[CANCEL_ORDER] Product ${item.productId} not found, skipping stock restore`);
        continue;
      }
      product.stock += item.quantity;
      await product.save({ transaction });
    }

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
