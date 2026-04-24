// WhatsApp Business API Configuration
// Documentação: https://developers.facebook.com/docs/whatsapp/cloud-api/

const whatsappConfig = {
  // Token de acesso da API do WhatsApp (obter em https://www.facebook.com/ia/whatsapp-business/)
  accessToken: process.env.WHATSAPP_ACCESS_TOKEN || 'seu_access_token_aqui',
  
  // ID do número de telefone (formato: 5599966817‌8)
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || 'seu_phone_number_id_aqui',
  
  // ID da versão da API
  apiVersion: 'v18.0',
  
  // URL base da API
  baseUrl: 'https://graph.instagram.com',
  
  // Número de telefone no formato internacional (ex: 5599966817‌8)
  businessPhoneNumber: process.env.WHATSAPP_BUSINESS_PHONE || '5599966817‌8',
  
  // ID da conta do WhatsApp Business
  businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || 'seu_business_account_id_aqui',
};

/**
 * Retorna o header de autorização para requisições à API
 */
const getAuthHeader = () => {
  return {
    'Authorization': `Bearer ${whatsappConfig.accessToken}`,
    'Content-Type': 'application/json',
  };
};

/**
 * Retorna a URL base da API para requisições
 */
const getApiUrl = () => {
  return `${whatsappConfig.baseUrl}/${whatsappConfig.apiVersion}/${whatsappConfig.phoneNumberId}`;
};

module.exports = {
  whatsappConfig,
  getAuthHeader,
  getApiUrl,
};
