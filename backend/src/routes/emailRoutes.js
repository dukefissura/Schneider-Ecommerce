const express = require('express');
const router = express.Router();
const EmailService = require('../services/EmailService');
const { authenticateToken, adminOnly } = require('../middleware/auth');

/**
 * POST /api/emails/verify
 * Verificar configuração do serviço de email
 * Admin apenas
 */
router.post('/verify', authenticateToken, adminOnly, async (req, res) => {
  try {
    const isConnected = await EmailService.verify();

    res.status(200).json({
      success: true,
      message: 'Conexão verificada com sucesso',
      connected: isConnected
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao verificar conexão',
      error: error.message
    });
  }
});

/**
 * POST /api/emails/send-welcome
 * Enviar email de boas-vindas (teste)
 */
router.post('/send-welcome', authenticateToken, adminOnly, async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: 'Email e nome são obrigatórios'
      });
    }

    const result = await EmailService.sendWelcomeEmail({ email, name });

    res.status(200).json({
      success: true,
      message: 'Email de boas-vindas enviado com sucesso',
      result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao enviar email',
      error: error.message
    });
  }
});

/* REMOVIDO: POST /api/emails/send-password-reset
 *
 * A rota montava o link do e-mail a partir de `resetUrl` e `resetToken`
 * enviados no CORPO da requisicao. Validava que o destinatario era o proprio
 * usuario autenticado, entao nao dava para mirar terceiros — mas permitia
 * fazer o dominio da loja despachar um e-mail com link arbitrario, que e
 * material pronto para engenharia social ("veio do site deles").
 *
 * Era tambem redundante: o fluxo real e POST /api/users/forgot-password, que
 * gera o token no servidor, guarda so o hash e monta o link a partir de
 * FRONTEND_URL. Nada no frontend chamava esta rota.
 */

module.exports = router;
