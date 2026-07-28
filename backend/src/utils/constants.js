/**
 * Application Constants
 * Centralized configuration values to avoid hardcoding
 */

module.exports = {
  // Authentication
  JWT_EXPIRATION: '7d',
  // 10, nao 9: o validador do frontend (frontend/src/utils/passwordValidator.js)
  // e o docstring do validador do backend ja exigiam 10. Com 9 aqui, o backend
  // aceitava uma senha que a interface classificava como fraca.
  // Ao alterar, atualize TAMBEM o validador do frontend.
  PASSWORD_MIN_LENGTH: 10,
  
  // Rate Limiting (ms)
  RATE_LIMIT: {
    LOGIN: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // 5 attempts maximum
    },
    REGISTER: {
      windowMs: 60 * 60 * 1000, // 1 hour
      max: 3, // 3 attempts maximum
    },
    API: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // 100 requests maximum
    },
  },

  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MIN_PAGE_SIZE: 1,

  // Validation Patterns
  REGEX: {
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    CPF: /^\d{11}$/,
    CEP: /^\d{5}-?\d{3}$/,
    PHONE: /^\d{10,11}$/,
  },

  // Business Rules
  FREE_SHIPPING_THRESHOLD: 100, // BRL
  FREE_SHIPPING_REGION: 'Uruguaiana',
  
  // Product
  MAX_PRODUCT_NAME_LENGTH: 255,
  MAX_PRODUCT_DESCRIPTION_LENGTH: 5000,
  
  // Order
  ORDER_NUMBER_PREFIX: 'ORD-',
  MAX_CART_ITEMS: 100,
  
  // Stripe
  STRIPE_CURRENCY: 'brl',
  
  // Files
  MAX_UPLOAD_SIZE: 50 * 1024 * 1024, // 50MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  
  // Email
  EMAIL_RETRY_ATTEMPTS: 3,
  EMAIL_RETRY_DELAYS: [1000, 5000, 15000], // ms
};
