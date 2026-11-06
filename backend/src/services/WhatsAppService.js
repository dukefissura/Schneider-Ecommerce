const axios = require('axios');
const { getApiUrl, getAuthHeader } = require('../config/whatsapp');
const logger = require('../utils/logger');

class WhatsAppService {
  /**
   * Envia uma mensagem de texto via WhatsApp API
   * @param {string} phoneNumber - Número de telefone do destinatário (formato internacional: 5599966817‌8)
   * @param {string} message - Texto da mensagem
   * @returns {Promise} Resposta da API
   */
  static async sendTextMessage(phoneNumber, message) {
    try {
      const url = `${getApiUrl()}/messages`;
      
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phoneNumber,
        type: 'text',
        text: {
          preview_url: true,
          body: message,
        },
      };

      const response = await axios.post(url, payload, {
        headers: getAuthHeader(),
      });

      logger.info('WhatsApp message sent:', response.data);
      return response.data;
    } catch (error) {
      logger.error('Error sending WhatsApp message:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Envia uma mensagem com template (pré-aprovada)
   * @param {string} phoneNumber - Número de telefone do destinatário
   * @param {string} templateName - Nome do template
   * @param {string} languageCode - Código do idioma (ex: 'pt_BR')
   * @returns {Promise} Resposta da API
   */
  static async sendTemplateMessage(phoneNumber, templateName, languageCode = 'pt_BR') {
    try {
      const url = `${getApiUrl()}/messages`;
      
      const payload = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: languageCode,
          },
        },
      };

      const response = await axios.post(url, payload, {
        headers: getAuthHeader(),
      });

      logger.info('WhatsApp template message sent:', response.data);
      return response.data;
    } catch (error) {
      logger.error('Error sending WhatsApp template:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Envia uma mensagem com botões
   * @param {string} phoneNumber - Número de telefone do destinatário
   * @param {string} bodyText - Texto do corpo
   * @param {Array} buttons - Array de botões { id, title }
   * @returns {Promise} Resposta da API
   */
  static async sendButtonMessage(phoneNumber, bodyText, buttons) {
    try {
      const url = `${getApiUrl()}/messages`;
      
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: {
            text: bodyText,
          },
          action: {
            buttons: buttons.map((btn, index) => ({
              type: 'reply',
              reply: {
                id: btn.id,
                title: btn.title,
              },
            })),
          },
        },
      };

      const response = await axios.post(url, payload, {
        headers: getAuthHeader(),
      });

      logger.info('WhatsApp button message sent:', response.data);
      return response.data;
    } catch (error) {
      logger.error('Error sending WhatsApp button message:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Envia uma mensagem com lista
   * @param {string} phoneNumber - Número de telefone do destinatário
   * @param {string} bodyText - Texto do corpo
   * @param {Array} sections - Array de seções com opções
   * @returns {Promise} Resposta da API
   */
  static async sendListMessage(phoneNumber, bodyText, sections) {
    try {
      const url = `${getApiUrl()}/messages`;
      
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phoneNumber,
        type: 'interactive',
        interactive: {
          type: 'list',
          body: {
            text: bodyText,
          },
          action: {
            button: 'Ver opções',
            sections: sections,
          },
        },
      };

      const response = await axios.post(url, payload, {
        headers: getAuthHeader(),
      });

      logger.info('WhatsApp list message sent:', response.data);
      return response.data;
    } catch (error) {
      logger.error('Error sending WhatsApp list message:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Envia uma imagem
   * @param {string} phoneNumber - Número de telefone do destinatário
   * @param {string} imageUrl - URL da imagem
   * @param {string} caption - Legenda (opcional)
   * @returns {Promise} Resposta da API
   */
  static async sendImageMessage(phoneNumber, imageUrl, caption = '') {
    try {
      const url = `${getApiUrl()}/messages`;
      
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phoneNumber,
        type: 'image',
        image: {
          link: imageUrl,
          caption: caption,
        },
      };

      const response = await axios.post(url, payload, {
        headers: getAuthHeader(),
      });

      logger.info('WhatsApp image message sent:', response.data);
      return response.data;
    } catch (error) {
      logger.error('Error sending WhatsApp image:', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = WhatsAppService;
