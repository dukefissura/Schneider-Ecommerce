const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/PaymentController');
const { authenticateToken } = require('../middleware/auth');

// Protected routes
router.post('/create-preference', authenticateToken, PaymentController.createPreference);
router.post('/create-pix', authenticateToken, PaymentController.createPixPayment);
router.get('/status/:paymentId', authenticateToken, PaymentController.getPaymentStatus);

// Webhook (no auth - Mercado Pago calls this)
router.post('/webhook', PaymentController.handleWebhook);

module.exports = router;
