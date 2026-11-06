import { criarCliente } from './http';
import { iniciarAtividade, terminarAtividade } from './atividade';

const api = criarCliente({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Flag to prevent redirect loop
let isRedirecting = false;

// Retry logic for failed requests
const maxRetries = 3;
const retryDelay = 1000; // 1 second

// Add token to requests
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Add retry count to config
    if (!config.retryCount) {
      config.retryCount = 0;
    }
    // Barra de progresso do topo. Requisicoes de fundo (autocomplete a cada
    // tecla, sincronia do carrinho) passam `semProgresso` para nao acende-la.
    if (!config.semProgresso) {
      config.__contaProgresso = true;
      iniciarAtividade();
    }
    return config;
  },
  error => Promise.reject(error)
);

// Handle errors with retry logic
api.interceptors.response.use(
  response => {
    if (response.config?.__contaProgresso) terminarAtividade();
    return response;
  },
  error => {
    const config = error.config;
    // Cada tentativa passou uma vez pelo interceptor de requisicao; a
    // repeticao abaixo (se houver) conta de novo.
    if (config?.__contaProgresso) terminarAtividade();
    const status = error.response?.status;
    const method = error.config?.method;
    
    // Retry apenas para GET (idempotente) que falhou por rede/timeout ou 503.
    //
    // Antes, QUALQUER 5xx era repetido 3x: durante uma queda do backend isso
    // multiplicava o trafego por 4 justamente quando o servidor estava caindo.
    // Um 500 e um erro deterministico — repetir nao ajuda; 503 (indisponivel
    // temporariamente) e falha de rede sao os casos em que faz sentido.
    const isGetRequest = error.config?.method?.toLowerCase() === 'get';
    const isNetworkError = !error.response;
    const isRetryableStatus = status === 503 || status === 504;

    if (isGetRequest && (isNetworkError || isRetryableStatus) && config && config.retryCount < maxRetries) {
      config.retryCount += 1;

      // Backoff exponencial com jitter: evita que todos os clientes voltem
      // ao mesmo tempo e derrubem o servidor de novo assim que ele sobe.
      const backoff = retryDelay * Math.pow(2, config.retryCount - 1);
      const jitter = Math.random() * retryDelay;

      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(api.request(config));
        }, backoff + jitter);
      });
    }
    
    // IMPORTANT: Only redirect to login on 401/403 for:
    // - GET requests on protected pages (profile, my-orders, admin)
    // - Requests that explicitly fail due to authentication
    // Do NOT logout on POST/PUT/DELETE failures or on public pages
    
    const protectedPages = ['/profile', '/my-orders', '/admin'];
    const isProtectedPage = protectedPages.some(path => window.location.pathname.includes(path));
    const isGetMethod = method?.toLowerCase() === 'get';
    
    // Only redirect if: 401/403 AND on a protected page AND GET request AND not already redirecting
    // This prevents accidentally logging out during POST failures (like checkout)
    const isAuthError = status === 401 || status === 403;
    if (isAuthError && isProtectedPage && isGetMethod && !isRedirecting) {
      isRedirecting = true;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      setTimeout(() => {
        if (window.location.pathname !== '/login') {
          window.location.href = '/login?error=session_expired';
        }
        isRedirecting = false;
      }, 500);
    }
    // For other auth errors, just reject the promise and let the component handle it
    
    return Promise.reject(error);
  }
);

/**
 * WhatsApp API Service
 * Métodos para integração com WhatsApp Business API
 */
export const whatsappService = {
  /**
   * Envia uma mensagem de texto simples
   */
  sendMessage: (phoneNumber, message) => {
    return api.post('/whatsapp/send-message', {
      phoneNumber,
      message,
    });
  },

  /**
   * Envia uma mensagem de contato/consulta
   */
  sendContactMessage: (phoneNumber, customerName, customerEmail, subject) => {
    return api.post('/whatsapp/send-contact', {
      phoneNumber,
      customerName,
      customerEmail,
      subject,
    });
  },

  /**
   * Envia informações de pedido
   */
  sendOrderMessage: (phoneNumber, orderId, total, items) => {
    return api.post('/whatsapp/send-order', {
      phoneNumber,
      orderId,
      total,
      items,
    });
  },

  /**
   * Envia uma mensagem usando template pré-aprovado
   */
  sendTemplate: (phoneNumber, templateName, languageCode = 'pt_BR') => {
    return api.post('/whatsapp/send-template', {
      phoneNumber,
      templateName,
      languageCode,
    });
  },
};

export default api;
