const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/PaymentController');
const { authenticateToken } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

// Protected routes
router.post('/create-preference', authenticateToken, validar(E.pagamento), PaymentController.createPreference);
router.post('/create-pix', authenticateToken, validar(E.pix), PaymentController.createPixPayment);
router.get('/status/:paymentId', authenticateToken, PaymentController.getPaymentStatus);

// Webhook (no auth - Mercado Pago calls this)
router.post('/webhook', PaymentController.handleWebhook);

module.exports = router;
