const { Order, OrderItem, User, Product } = require('../models');
const Sequelize = require('sequelize');

exports.getDashboardStats = async (req, res) => {
  try {
    // Total orders
    const totalOrders = await Order.count();

    // Total revenue (exclude failed/cancelled)
    const totalRevenue = await Order.sum('totalPrice', {
      where: {
        status: { [Sequelize.Op.notIn]: ['cancelled'] },
        paymentStatus: { [Sequelize.Op.notIn]: ['failed'] },
      },
    });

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
        status: { [Sequelize.Op.notIn]: ['cancelled'] },
        paymentStatus: { [Sequelize.Op.notIn]: ['failed'] },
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
        [Sequelize.fn('COUNT', Sequelize.col('OrderItem.id')), 'totalSold'],
        [Sequelize.fn('SUM', Sequelize.col('OrderItem.subtotal')), 'revenue'],
      ],
      include: [{ model: Product, attributes: ['id', 'name', 'price'] }],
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
          where: { status: { [Sequelize.Op.notIn]: ['cancelled'] }, paymentStatus: { [Sequelize.Op.notIn]: ['failed'] } },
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
