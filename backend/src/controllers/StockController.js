const { Product, StockMovement } = require('../models');
const { Op } = require('sequelize');

exports.getStock = async (req, res) => {
  try {
    const { filter } = req.query; // 'low' | 'out' | all
    let where = {};
    if (filter === 'low')  where = { stock: { [Op.gt]: 0, [Op.lte]: 5 } };
    if (filter === 'out')  where = { stock: { [Op.lte]: 0 } };
    const products = await Product.findAll({ where, order: [['stock', 'ASC'], ['name', 'ASC']], attributes: ['id', 'name', 'sku', 'stock', 'price', 'active'] });
    res.json(products);
  } catch (err) {
    console.error('Erro ao buscar estoque:', err);
    res.status(500).json({ message: 'Erro ao buscar estoque', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

exports.adjustStock = async (req, res) => {
  try {
    const { productId, type, quantity, reason } = req.body;
    if (!productId || !type || !quantity) return res.status(400).json({ message: 'productId, type e quantity são obrigatórios' });

    const product = await Product.findByPk(productId);
    if (!product) return res.status(404).json({ message: 'Produto não encontrado' });

    const qty = parseInt(quantity);
    let newStock = product.stock;
    if (type === 'in')         newStock += qty;
    else if (type === 'out')   newStock = Math.max(0, newStock - qty);
    else if (type === 'adjustment') newStock = qty;

    await product.update({ stock: newStock });
    await StockMovement.create({ productId, type, quantity: qty, reason: reason || null, userId: req.user?.id || null });

    res.json({ product: { id: product.id, name: product.name, stock: newStock } });
  } catch (err) {
    console.error('Erro ao ajustar estoque:', err);
    res.status(500).json({ message: 'Erro ao ajustar estoque', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

exports.getMovements = async (req, res) => {
  try {
    const { productId, limit = 30 } = req.query;
    const where = productId ? { productId } : {};
    const movements = await StockMovement.findAll({
      where,
      include: [{ model: Product, attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
    });
    res.json(movements);
  } catch (err) {
    console.error('Erro ao buscar movimentações:', err);
    res.status(500).json({ message: 'Erro ao buscar movimentações', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};
