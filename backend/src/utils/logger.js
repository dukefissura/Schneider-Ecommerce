/**
 * Centralized Logger Service
 * Handles development and production logging with consistent format
 */

const isDev = process.env.NODE_ENV === 'development';
const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

const logger = {
  /**
   * Log error with context
   * @param {string} label - Error identifier/context
   * @param {any} data - Error data or object
   */
  error: (label, data) => {
    if (isDev || isTest) {
      console.error(`[❌ ${label}]`, data);
    } else if (isProduction) {
      // In production, send to error tracking service (Sentry, DataDog, etc)
      // TODO: Implement error tracking service
      // Sentry.captureException(data, { tags: { label } });
    }
  },

  /**
   * Log warning message
   * @param {string} label - Warning identifier/context
   * @param {any} data - Warning data
   */
  warn: (label, data) => {
    if (isDev || isTest) {
      console.warn(`[⚠️  ${label}]`, data);
    }
    // Warnings not sent to production logging service
  },

  /**
   * Log info message
   * @param {string} label - Info identifier/context
   * @param {any} data - Info data
   */
  info: (label, data) => {
    if (isDev || isTest) {
      console.log(`[ℹ️  ${label}]`, data);
    }
    // Info logs not in production (can be added if needed)
  },

  /**
   * Log debug message (development only)
   * @param {string} label - Debug identifier/context
   * @param {any} data - Debug data
   */
  debug: (label, data) => {
    if (isDev) {
      console.log(`[🔵 ${label}]`, data);
    }
  }
};

module.exports = logger;
