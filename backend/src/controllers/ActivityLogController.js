const { Op } = require('sequelize');
const { ActivityLog, User } = require('../models');
const logger = require('../utils/logger');

exports.log = async (userId, action, entity, entityId, detail, ip) => {
  try {
    await ActivityLog.create({ userId, action, entity, entityId, detail: detail ? JSON.stringify(detail) : null, ip: ip || null });
  } catch (e) {
    // Non-critical, don't throw
    logger.error('ActivityLog error:', e.message);
  }
};

exports.getLogs = async (req, res) => {
  try {
    const safePage = Math.max(1, parseInt(req.query.page) || 1);
    const safeLimit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (safePage - 1) * safeLimit;
    // tipo: 'login' (entradas na conta) | 'alteracao' (acoes de admin) | todos
    const where = {};
    if (req.query.tipo === 'login') where.action = 'login';
    if (req.query.tipo === 'alteracao') where.action = { [Op.ne]: 'login' };
    const { count, rows } = await ActivityLog.findAndCountAll({
      where,
      include: [{ model: User, as: 'admin', attributes: ['id', 'name', 'email'], required: false }],
      order: [['createdAt', 'DESC']],
      limit: safeLimit,
      offset,
    });
    res.json({ total: count, page: safePage, pages: Math.ceil(count / safeLimit), data: rows });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar logs', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};
