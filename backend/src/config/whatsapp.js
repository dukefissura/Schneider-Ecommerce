// WhatsApp Business API Configuration
// Documentação: https://developers.facebook.com/docs/whatsapp/cloud-api/

/* Sem valores de fallback para credenciais. Os placeholders anteriores
   ('seu_access_token_aqui' e afins) estao versionados no repositorio: nao
   autenticam nada, mas mascaram a falta de configuracao — a chamada saía com
   um Bearer invalido e o erro voltava da Meta, em vez de aparecer aqui. Sem
   fallback, `isConfigured` diz na hora o que esta faltando. */
const whatsappConfig = {
  // Token de acesso da API do WhatsApp (obter em https://www.facebook.com/ia/whatsapp-business/)
  accessToken: process.env.WHATSAPP_ACCESS_TOKEN || null,

  // ID do número de telefone
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || null,

  // ID da versão da API
  apiVersion: 'v18.0',

  // URL base da API
  baseUrl: 'https://graph.instagram.com',

  // Número de telefone no formato internacional
  businessPhoneNumber: process.env.WHATSAPP_BUSINESS_PHONE || null,

  // ID da conta do WhatsApp Business
  businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || null,
};

/**
 * Diz se a integracao tem o minimo para funcionar. Quem chama a API deve
 * checar antes, em vez de disparar uma requisicao fadada a falhar.
 */
const isConfigured = () => Boolean(whatsappConfig.accessToken && whatsappConfig.phoneNumberId);

/**
 * Retorna o header de autorização para requisições à API
 */
const getAuthHeader = () => {
  /* Falha aqui, e nao na Meta. Com o placeholder antigo a requisicao saía e
     voltava um 401 generico da API, que nao dizia que o problema era a
     variavel de ambiente ausente. Os metodos do WhatsAppService ja envolvem
     as chamadas em try/catch, entao este erro aparece no log com o motivo. */
  if (!whatsappConfig.accessToken) {
    throw new Error('WHATSAPP_ACCESS_TOKEN não configurada — integração do WhatsApp indisponível');
  }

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
  isConfigured,
  getAuthHeader,
  getApiUrl,
};
