const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/OrderController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Protected routes
router.post('/', authenticateToken, OrderController.createOrder);
router.get('/my-orders', authenticateToken, OrderController.getMyOrders);
router.get('/:id', authenticateToken, OrderController.getOrderById);
router.put('/:id/cancel', authenticateToken, OrderController.cancelOrder);

// Admin routes
router.get('/', authenticateToken, adminOnly, OrderController.getAllOrders);
router.put('/:id/status', authenticateToken, adminOnly, OrderController.updateOrderStatus);
router.put('/:id/tracking', authenticateToken, adminOnly, OrderController.updateTracking);
router.put('/:id/payment-status', authenticateToken, adminOnly, OrderController.updatePaymentStatus);

module.exports = router;
