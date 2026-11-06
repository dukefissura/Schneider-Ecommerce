const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/OrderController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

// Protected routes
router.post('/', authenticateToken, validar(E.pedido), OrderController.createOrder);
router.get('/my-orders', authenticateToken, OrderController.getMyOrders);
router.get('/:id', authenticateToken, OrderController.getOrderById);
router.put('/:id/cancel', authenticateToken, OrderController.cancelOrder);

// Admin routes
router.get('/', authenticateToken, adminOnly, OrderController.getAllOrders);
router.put('/:id/status', authenticateToken, adminOnly, validar(E.situacaoDoPedido), OrderController.updateOrderStatus);
router.put('/:id/tracking', authenticateToken, adminOnly, validar(E.rastreio), OrderController.updateTracking);
router.put('/:id/payment-status', authenticateToken, adminOnly, validar(E.situacaoDoPagamento), OrderController.updatePaymentStatus);

module.exports = router;
