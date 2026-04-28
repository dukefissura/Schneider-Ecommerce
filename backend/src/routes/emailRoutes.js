const express = require('express');
const router = express.Router();
const EmailService = require('../services/EmailService');
const { authenticateToken } = require('../middleware/auth');
const { passwordResetLimiter } = require('../middleware/rateLimiter');

/**
 * POST /api/emails/verify
 * Verificar configuração do serviço de email
 * Admin apenas
 */
router.post('/verify', authenticateToken, async (req, res) => {
  try {
    // Verificar se é admin (futura implementação)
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
router.post('/send-welcome', authenticateToken, async (req, res) => {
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

/**
 * POST /api/emails/send-password-reset
 * Enviar email de reset de senha
 */
router.post('/send-password-reset', authenticateToken, passwordResetLimiter, async (req, res) => {
  try {
    const { email, name, resetUrl, resetToken } = req.body;

    // Validar que o email pertence ao usuário autenticado
    if (email !== req.user.email) {
      return res.status(403).json({
        success: false,
        message: 'Você só pode pedir reset de sua própria senha'
      });
    }

    if (!email || !name || !resetUrl) {
      return res.status(400).json({
        success: false,
        message: 'Email, nome e resetUrl são obrigatórios'
      });
    }

    const result = await EmailService.sendPasswordResetEmail(
      { email, name },
      resetToken,
      resetUrl
    );

    res.status(200).json({
      success: true,
      message: 'Email de reset de senha enviado com sucesso',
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

module.exports = router;
