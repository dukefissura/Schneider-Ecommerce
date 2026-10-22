const { Op } = require('sequelize');
const { Product, Order, User } = require('../models');
const { escapeLikeString } = require('../utils/validators');
const logger = require('../utils/logger');

const POR_GRUPO = 5;

/**
 * GET /api/admin/search?q= — busca única do admin: produto (nome ou código),
 * pedido (número ou cliente) e cliente (nome ou e-mail). Antes era preciso
 * saber em qual tela procurar.
 */
exports.buscar = async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 80);
  if (q.length < 2) return res.json({ produtos: [], pedidos: [], clientes: [] });
  const termo = `%${escapeLikeString(q)}%`;

  try {
    const [produtos, pedidos, clientes] = await Promise.all([
      Product.findAll({
        where: { [Op.or]: [{ name: { [Op.like]: termo } }, { sku: { [Op.like]: termo } }] },
        attributes: ['id', 'name', 'sku', 'active', 'stock'],
        order: [['active', 'DESC'], ['name', 'ASC']],
        limit: POR_GRUPO,
      }),
      Order.findAll({
        where: {
          [Op.or]: [
            { orderNumber: { [Op.like]: termo } },
            { '$User.name$': { [Op.like]: termo } },
            { '$User.email$': { [Op.like]: termo } },
          ],
        },
        include: [{ model: User, attributes: ['name', 'email'] }],
        attributes: ['id', 'orderNumber', 'status', 'paymentStatus', 'totalPrice', 'createdAt'],
        order: [['createdAt', 'DESC']],
        limit: POR_GRUPO,
        subQuery: false,
      }),
      User.findAll({
        where: { role: 'customer', [Op.or]: [{ name: { [Op.like]: termo } }, { email: { [Op.like]: termo } }] },
        attributes: ['id', 'name', 'email'],
        order: [['name', 'ASC']],
        limit: POR_GRUPO,
      }),
    ]);
    res.json({ produtos, pedidos, clientes });
  } catch (error) {
    logger.error('Erro na busca do admin:', error);
    res.status(500).json({ message: 'Não foi possível buscar.' });
  }
};
