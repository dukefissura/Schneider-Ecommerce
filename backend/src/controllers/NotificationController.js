const { Notification, User } = require('../models');
const logger = require('../utils/logger');

exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const safePage = Math.max(1, parseInt(req.query.page) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const { unreadOnly = false } = req.query;
    const offset = (safePage - 1) * safeLimit;

    const where = { userId };
    if (unreadOnly === 'true') {
      where.isRead = false;
    }

    const notifications = await Notification.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: safeLimit,
      offset
    });

    res.json({
      data: notifications.rows,
      total: notifications.count,
      page: safePage,
      pages: Math.ceil(notifications.count / safeLimit)
    });
  } catch (error) {
    logger.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Erro ao buscar notificações' });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const notification = await Notification.findOne({ where: { id, userId } });
    if (!notification) {
      return res.status(404).json({ message: 'Notificação não encontrada' });
    }

    await notification.update({ isRead: true });
    res.json(notification);
  } catch (error) {
    logger.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Erro ao marcar notificação' });
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.update({ isRead: true }, { where: { userId, isRead: false } });
    res.json({ message: 'Todas as notificações marcadas como lidas' });
  } catch (error) {
    logger.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Erro ao marcar notificações' });
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const notification = await Notification.findOne({ where: { id, userId } });
    if (!notification) {
      return res.status(404).json({ message: 'Notificação não encontrada' });
    }

    await notification.destroy();
    res.json({ message: 'Notificação deletada com sucesso' });
  } catch (error) {
    logger.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Erro ao deletar notificação' });
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const count = await Notification.count({ where: { userId, isRead: false } });
    res.json({ unreadCount: count });
  } catch (error) {
    logger.error('Error getting unread count:', error);
    res.status(500).json({ message: 'Erro ao contar notificações' });
  }
};

// Admin: Create notification
exports.createNotification = async (req, res) => {
  try {
    const { userId, type, title, message, relatedOrderId, relatedProductId } = req.body;

    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      relatedOrderId,
      relatedProductId
    });

    res.status(201).json(notification);
  } catch (error) {
    logger.error('Error creating notification:', error);
    res.status(500).json({ message: 'Erro ao criar notificação' });
  }
};
