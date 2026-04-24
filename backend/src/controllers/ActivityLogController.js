const { ActivityLog, User } = require('../models');

exports.log = async (userId, action, entity, entityId, detail, ip) => {
  try {
    await ActivityLog.create({ userId, action, entity, entityId, detail: detail ? JSON.stringify(detail) : null, ip: ip || null });
  } catch (e) {
    // Non-critical, don't throw
    console.error('ActivityLog error:', e.message);
  }
};

exports.getLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * parseInt(limit);
    const { count, rows } = await ActivityLog.findAndCountAll({
      include: [{ model: User, as: 'admin', attributes: ['id', 'name', 'email'], required: false }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset,
    });
    res.json({ total: count, page: parseInt(page), data: rows });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar logs', error: err.message });
  }
};
