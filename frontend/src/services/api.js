import axios from 'axios';

const api = axios.create({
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
    return config;
  },
  error => Promise.reject(error)
);

// Handle errors with retry logic
api.interceptors.response.use(
  response => response,
  error => {
    const config = error.config;
    const status = error.response?.status;
    const url = error.config?.url;
    const method = error.config?.method;
    
    // Retry logic for 5xx errors (server errors) — only safe GET requests
    const isGetRequest = error.config?.method?.toLowerCase() === 'get';
    if (isGetRequest && status >= 500 && config && config.retryCount < maxRetries) {
      config.retryCount += 1;
      
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(api.request(config));
        }, retryDelay * config.retryCount);
      });
    }
    
    // IMPORTANT: Only redirect to login on 401/403 for:
    // - GET requests on protected pages (profile, my-orders, admin)
    // - Requests that explicitly fail due to authentication
    // Do NOT logout on POST/PUT/DELETE failures or on public pages
    
    const protectedPages = ['/profile', '/my-orders', '/admin'];
    const isProtectedPage = protectedPages.some(path => window.location.pathname.includes(path));
    const isGetRequest = method?.toLowerCase() === 'get';
    
    // Only redirect if: 401/403 AND on a protected page AND GET request AND not already redirecting
    // This prevents accidentally logging out during POST failures (like checkout)
    const isAuthError = status === 401 || status === 403;
    if (isAuthError && isProtectedPage && isGetRequest && !isRedirecting) {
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
