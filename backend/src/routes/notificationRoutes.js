const express = require('express');
const NotificationController = require('../controllers/NotificationController');
const { authenticateToken } = require('../middleware/auth');
const { adminOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, NotificationController.getNotifications);
router.get('/unread-count', authenticateToken, NotificationController.getUnreadCount);
router.patch('/:id/read', authenticateToken, NotificationController.markAsRead);
router.patch('/mark-all-read', authenticateToken, NotificationController.markAllAsRead);
router.delete('/:id', authenticateToken, NotificationController.deleteNotification);

// Admin routes
router.post('/', authenticateToken, adminOnly, NotificationController.createNotification);

module.exports = router;
