const express = require('express');
const router = express.Router();
const WhatsAppController = require('../controllers/WhatsAppController');
const { authenticateToken } = require('../middleware/auth');

// Rotas públicas (webhook do WhatsApp)
router.get('/webhook', WhatsAppController.validateWebhook);
router.post('/webhook', WhatsAppController.handleWebhook);

// Rotas protegidas (requerem autenticação)
router.post('/send-message', authenticateToken, WhatsAppController.sendMessage);
router.post('/send-contact', authenticateToken, WhatsAppController.sendContactMessage);
router.post('/send-order', authenticateToken, WhatsAppController.sendOrderMessage);
router.post('/send-template', authenticateToken, WhatsAppController.sendTemplate);

module.exports = router;
