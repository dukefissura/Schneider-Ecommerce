const express = require('express');
const router = express.Router();
const WhatsAppController = require('../controllers/WhatsAppController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Rotas públicas (webhook do WhatsApp)
router.get('/webhook', WhatsAppController.validateWebhook);
router.post('/webhook', WhatsAppController.handleWebhook);

// Envio de mensagens: ADMIN apenas.
// Estas rotas disparam mensagens pelo numero verificado da loja. Liberadas a
// qualquer usuario autenticado, permitiriam enviar phishing com a marca da
// empresa para numeros arbitrarios — com custo por mensagem e risco de
// banimento da conta WhatsApp Business.
router.post('/send-message', authenticateToken, adminOnly, WhatsAppController.sendMessage);
router.post('/send-contact', authenticateToken, adminOnly, WhatsAppController.sendContactMessage);
router.post('/send-order', authenticateToken, adminOnly, WhatsAppController.sendOrderMessage);
router.post('/send-template', authenticateToken, adminOnly, WhatsAppController.sendTemplate);

module.exports = router;
