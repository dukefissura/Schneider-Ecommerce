const { Product, StockMovement } = require('../models');
const { sequelize } = require('../config/database');
const { Op, literal } = require('sequelize');
const { ESTOQUE_MINIMO_PADRAO, whereParaRepor } = require('../services/StockService');
const logger = require('../utils/logger');

// Mesmos valores do ENUM do model StockMovement.
const TIPOS_VALIDOS = ['in', 'out', 'adjustment'];

exports.getStock = async (req, res) => {
  try {
    // 'repor': ativos no minimo ou abaixo (inclui zerados) | 'low': no minimo
    // mas ainda com estoque | 'out': zerados | sem filtro: todos.
    const { filter } = req.query;
    let where = {};
    if (filter === 'repor') where = whereParaRepor();
    if (filter === 'low') {
      where = { stock: { [Op.gt]: 0 }, [Op.and]: [literal(`\`Product\`.\`stock\` <= COALESCE(\`Product\`.\`minStock\`, ${ESTOQUE_MINIMO_PADRAO})`)] };
    }
    if (filter === 'out') where = { stock: { [Op.lte]: 0 } };
    const products = await Product.findAll({ where, order: [['stock', 'ASC'], ['name', 'ASC']], attributes: ['id', 'name', 'sku', 'stock', 'minStock', 'price', 'active'] });
    res.json({ padrao: ESTOQUE_MINIMO_PADRAO, produtos: products });
  } catch (err) {
    logger.error('Erro ao buscar estoque:', err);
    res.status(500).json({ message: 'Erro ao buscar estoque', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

exports.adjustStock = async (req, res) => {
  const { productId, type, quantity, reason } = req.body;

  if (!productId || !type || quantity === undefined || quantity === null || quantity === '') {
    return res.status(400).json({ message: 'productId, type e quantity são obrigatórios' });
  }

  if (!TIPOS_VALIDOS.includes(type)) {
    // Antes um tipo desconhecido passava direto: o estoque ficava intacto mas
    // o StockMovement era criado assim mesmo, com valor fora do ENUM.
    return res.status(400).json({ message: `Tipo inválido. Use: ${TIPOS_VALIDOS.join(', ')}` });
  }

  // `parseInt('abc')` e NaN, e o codigo anterior somava isso ao estoque —
  // gravava NaN na coluna sem nenhuma checagem.
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 0) {
    return res.status(400).json({ message: 'quantity deve ser um número inteiro não negativo' });
  }

  // Transacao com lock da linha: dois admins ajustando o mesmo produto ao
  // mesmo tempo liam o estoque antigo e o ultimo a gravar sobrescrevia o
  // outro. E o movimento era criado FORA de qualquer transacao — se falhasse,
  // o estoque mudava sem deixar rastro no livro.
  const transaction = await sequelize.transaction();
  try {
    const product = await Product.findByPk(productId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!product) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Produto não encontrado' });
    }

    let newStock = product.stock;
    if (type === 'in') newStock += qty;
    else if (type === 'out') newStock = Math.max(0, newStock - qty);
    else newStock = qty; // 'adjustment': define o valor absoluto

    await product.update({ stock: newStock }, { transaction });
    await StockMovement.create({
      productId,
      type,
      quantity: qty,
      reason: reason || null,
      userId: req.user?.id || null,
    }, { transaction });

    await transaction.commit();

    res.json({ product: { id: product.id, name: product.name, stock: newStock } });
  } catch (err) {
    await transaction.rollback();
    logger.error('Erro ao ajustar estoque:', err);
    res.status(500).json({ message: 'Erro ao ajustar estoque', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

/** PATCH /api/stock/:id/min — estoque minimo do produto (null = padrao). */
exports.setMinStock = async (req, res) => {
  const bruto = req.body?.minStock;
  const minimo = bruto === null || bruto === '' || bruto === undefined ? null : Number(bruto);
  if (minimo !== null && (!Number.isInteger(minimo) || minimo < 0 || minimo > 100000)) {
    return res.status(400).json({ message: 'O mínimo deve ser um número inteiro de 0 a 100000, ou vazio para usar o padrão.' });
  }
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Produto não encontrado' });
    await product.update({ minStock: minimo });
    res.json({ id: product.id, minStock: product.minStock, padrao: ESTOQUE_MINIMO_PADRAO });
  } catch (err) {
    logger.error('Erro ao salvar estoque mínimo:', err);
    res.status(500).json({ message: 'Erro ao salvar o estoque mínimo' });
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
    logger.error('Erro ao buscar movimentações:', err);
    res.status(500).json({ message: 'Erro ao buscar movimentações', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};
