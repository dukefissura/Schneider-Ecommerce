const WhatsAppService = require('../services/WhatsAppService');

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
      console.error('WhatsApp send message error:', error);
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
      console.error('WhatsApp send contact error:', error);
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
      console.error('WhatsApp send order error:', error);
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
      console.error('WhatsApp send template error:', error);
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
            console.log('Mensagem recebida:', {
              from: message.from,
              type: message.type,
              text: message.text?.body,
              timestamp: message.timestamp,
            });

            // Aqui você pode processar a mensagem recebida
            // Salvar em banco de dados, responder automaticamente, etc
          }

          if (status) {
            console.log('Status da mensagem:', {
              messageId: status.id,
              status: status.status,
              timestamp: status.timestamp,
            });
          }
        });
      });

      return res.status(200).json({ status: 'received' });
    } catch (error) {
      console.error('Webhook error:', error);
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

      const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'seu_verify_token_aqui';

      if (mode === 'subscribe' && token === verifyToken) {
        console.log('Webhook validado com sucesso');
        return res.status(200).send(challenge);
      }

      return res.status(403).json({ error: 'Token de verificação inválido' });
    } catch (error) {
      console.error('Webhook validation error:', error);
      return res.status(500).json({
        error: 'Erro ao validar webhook',
        details: error.message,
      });
    }
  }
}

module.exports = WhatsAppController;
