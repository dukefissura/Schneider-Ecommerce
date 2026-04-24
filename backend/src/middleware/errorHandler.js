/**
 * Standardized Error Handler Middleware
 * Ensures consistent error response format across all API endpoints
 */

const logger = require('../utils/logger');

/**
 * Error handling middleware for Express
 * Must be the last middleware defined in the app
 * @param {Error} err - The error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function (required even if unused)
 */
const errorHandler = (err, req, res, next) => {
  // Extract status code (default to 500)
  const statusCode = err.statusCode || err.status || 500;

  // Log the error with context
  logger.error('API_ERROR', {
    method: req.method,
    path: req.path,
    status: statusCode,
    message: err.message,
    userId: req.user?.id,
    userAgent: req.get('user-agent')
  });

  // Standard error response format
  const response = {
    success: false,
    message: err.message || 'Internal server error',
    code: err.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      details: err.details || err.errors
    })
  };

  // Send error response
  res.status(statusCode).json(response);
};

/**
 * Wrapper for async route handlers to catch errors
 * @param {Function} fn - Async route handler
 * @returns {Function} Wrapped function that catches errors
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  errorHandler,
  asyncHandler
};
