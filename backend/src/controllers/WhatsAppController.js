const crypto = require('crypto');
const WhatsAppService = require('../services/WhatsAppService');
const logger = require('../utils/logger');

/**
 * Verifica a assinatura X-Hub-Signature-256 que a Meta envia no webhook.
 *
 * Em producao, a ausencia de WHATSAPP_APP_SECRET REJEITA a requisicao. Antes
 * ela apenas registrava um erro e deixava passar — o endpoint e publico, entao
 * sem segredo qualquer um podia enviar payload forjado. O comentario dizia
 * seguir "o mesmo padrao do Mercado Pago", mas aquele webhook faz o oposto:
 * recusa em producao. Fora de producao segue liberado, para nao exigir a
 * configuracao da Meta em ambiente local.
 *
 * @param {import('express').Request} req
 * @returns {boolean} true se a requisicao pode ser processada
 */
function verifyWhatsAppSignature(req) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      logger.error('[WhatsApp Webhook] WHATSAPP_APP_SECRET não configurada — requisição rejeitada');
      return false;
    }
    logger.warn('[WhatsApp Webhook] WHATSAPP_APP_SECRET não configurada — assinatura NÃO verificada (apenas fora de produção)');
    return true;
  }

  const header = req.headers['x-hub-signature-256'];
  if (!header || !header.startsWith('sha256=')) {
    logger.warn('[WhatsApp Webhook] Assinatura ausente — requisição rejeitada');
    return false;
  }

  // O HMAC e calculado sobre o corpo bruto. `express.json` ja consumiu o
  // stream, entao reserializamos — funciona porque a Meta envia JSON compacto.
  const payload = JSON.stringify(req.body);
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const received = header.slice('sha256='.length);

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(received, 'hex'));
  } catch (_) {
    return false;
  }
}

class WhatsAppController {
  /**
   * POST /whatsapp/send-message
   * Envia uma mensagem de texto simples via WhatsApp
   */
  static async sendMessage(req, res) {
    try {
      const { phoneNumber, message } = req.body;

      // Validação
      if (!phoneNumber || !message) {
        return res.status(400).json({
          error: 'phoneNumber e message são obrigatórios',
        });
      }

      // Formatar número de telefone (remover caracteres especiais)
      const formattedPhone = phoneNumber.replace(/\D/g, '');

      // Enviar mensagem via WhatsApp API
      const result = await WhatsAppService.sendTextMessage(formattedPhone, message);

      return res.status(200).json({
        success: true,
        message: 'Mensagem enviada com sucesso',
        messageId: result.messages?.[0]?.id || null,
      });
    } catch (error) {
      logger.error('WhatsApp send message error:', error);
      return res.status(500).json({
        error: 'Erro ao enviar mensagem via WhatsApp',
        ...(process.env.NODE_ENV === 'development' && { details: error.message }),
      });
    }
  }

  /**
   * POST /whatsapp/send-contact
   * Envia uma mensagem de contato/consulta
   */
  static async sendContactMessage(req, res) {
    try {
      const { phoneNumber, customerName, customerEmail, subject } = req.body;

      if (!phoneNumber || !customerName || !subject) {
        return res.status(400).json({
          error: 'phoneNumber, customerName e subject são obrigatórios',
        });
      }

      const formattedPhone = phoneNumber.replace(/\D/g, '');

      const message = `
🎯 Nova Consulta Recebida

👤 Cliente: ${customerName}
📧 Email: ${customerEmail || 'Não informado'}
📝 Assunto: ${subject}

⏰ Timestamp: ${new Date().toLocaleString('pt-BR')}
      `.trim();

      const result = await WhatsAppService.sendTextMessage(formattedPhone, message);

      return res.status(200).json({
        success: true,
        message: 'Consulta enviada com sucesso',
        messageId: result.messages?.[0]?.id || null,
      });
    } catch (error) {
      logger.error('WhatsApp send contact error:', error);
      return res.status(500).json({
        error: 'Erro ao enviar consulta via WhatsApp',
        ...(process.env.NODE_ENV === 'development' && { details: error.message }),
      });
    }
  }

  /**
   * POST /whatsapp/send-order
   * Envia informações do pedido via WhatsApp
   */
  static async sendOrderMessage(req, res) {
    try {
      const { phoneNumber, orderId, total, items } = req.body;

      if (!phoneNumber || !orderId) {
        return res.status(400).json({
          error: 'phoneNumber e orderId são obrigatórios',
        });
      }

      const formattedPhone = phoneNumber.replace(/\D/g, '');

      let itemsText = items?.map(item => `• ${item.name} - R$ ${parseFloat(item.price).toFixed(2)}`).join('\n') || 'N/A';

      const message = `
🛍️ Seu Pedido foi Confirmado!

📦 Número do Pedido: #${orderId}
💰 Total: R$ ${parseFloat(total).toFixed(2)}

📋 Itens:
${itemsText}

✅ Você pode rastrear seu pedido em nosso site
Obrigado pela compra!
      `.trim();

      const result = await WhatsAppService.sendTextMessage(formattedPhone, message);

      return res.status(200).json({
        success: true,
        message: 'Pedido enviado via WhatsApp',
        messageId: result.messages?.[0]?.id || null,
      });
    } catch (error) {
      logger.error('WhatsApp send order error:', error);
      return res.status(500).json({
        error: 'Erro ao enviar pedido via WhatsApp',
        ...(process.env.NODE_ENV === 'development' && { details: error.message }),
      });
    }
  }

  /**
   * POST /whatsapp/send-template
   * Envia uma mensagem usando template pré-aprovado
   */
  static async sendTemplate(req, res) {
    try {
      const { phoneNumber, templateName, languageCode = 'pt_BR' } = req.body;

      if (!phoneNumber || !templateName) {
        return res.status(400).json({
          error: 'phoneNumber e templateName são obrigatórios',
        });
      }

      const formattedPhone = phoneNumber.replace(/\D/g, '');
      const result = await WhatsAppService.sendTemplateMessage(formattedPhone, templateName, languageCode);

      return res.status(200).json({
        success: true,
        message: 'Template enviado com sucesso',
        messageId: result.messages?.[0]?.id || null,
      });
    } catch (error) {
      logger.error('WhatsApp send template error:', error);
      return res.status(500).json({
        error: 'Erro ao enviar template via WhatsApp',
        ...(process.env.NODE_ENV === 'development' && { details: error.message }),
      });
    }
  }

  /**
   * POST /whatsapp/webhook
   * Recebe mensagens e eventos do WhatsApp
   */
  static async handleWebhook(req, res) {
    if (!verifyWhatsAppSignature(req)) {
      return res.sendStatus(401);
    }

    try {
      const { entry } = req.body;

      if (!entry) {
        return res.status(200).json({ status: 'received' });
      }

      // Processar eventos do WhatsApp
      entry.forEach(e => {
        e.changes?.forEach(change => {
          const message = change.value?.messages?.[0];
          const status = change.value?.statuses?.[0];

          if (message) {
            // Sem número e sem texto: o log não guarda conversa de cliente.
            logger.info('Mensagem recebida no WhatsApp', { tipo: message.type, timestamp: message.timestamp });

            // Aqui você pode processar a mensagem recebida
            // Salvar em banco de dados, responder automaticamente, etc
          }

          if (status) {
            logger.info('Status da mensagem:', {
              messageId: status.id,
              status: status.status,
              timestamp: status.timestamp,
            });
          }
        });
      });

      return res.status(200).json({ status: 'received' });
    } catch (error) {
      logger.error('Webhook error:', error);
      return res.status(500).json({
        error: 'Erro ao processar webhook',
        details: error.message,
      });
    }
  }

  /**
   * GET /whatsapp/webhook
   * Validação de webhook do WhatsApp
   */
  static async validateWebhook(req, res) {
    try {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      /* Sem fallback: o valor antigo ('seu_verify_token_aqui') esta versionado
         no repositorio, entao qualquer um com acesso ao codigo completaria o
         handshake. Sem a variavel configurada, o handshake simplesmente falha. */
      const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
      if (!verifyToken) {
        logger.error('[WhatsApp Webhook] WHATSAPP_VERIFY_TOKEN não configurada — validação recusada');
        return res.status(503).json({ error: 'Webhook não configurado' });
      }

      if (mode === 'subscribe' && token === verifyToken) {
        logger.info('Webhook validado com sucesso');
        return res.status(200).send(challenge);
      }

      return res.status(403).json({ error: 'Token de verificação inválido' });
    } catch (error) {
      logger.error('Webhook validation error:', error);
      return res.status(500).json({
        error: 'Erro ao validar webhook',
        details: error.message,
      });
    }
  }
}

module.exports = WhatsAppController;
