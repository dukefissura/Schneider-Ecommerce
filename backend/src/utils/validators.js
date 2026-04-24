/**
 * Utility functions for common operations
 */

/**
 * Validar e sanitizar parâmetros de paginação
 * @param {number} page - Número da página (padrão: 1)
 * @param {number} limit - Limite de itens por página (padrão: 20, máximo: 100)
 * @returns {object} { page, limit, offset }
 */
function getPagination(page = 1, limit = 20, maxLimit = 100) {
  const parsedPage = Math.max(1, parseInt(page) || 1);
  const parsedLimit = Math.min(parseInt(limit) || 20, maxLimit);
  const offset = (parsedPage - 1) * parsedLimit;
  
  return {
    page: parsedPage,
    limit: parsedLimit,
    offset
  };
}

/**
 * Validar rating (deve estar entre 1-5)
 * @param {number} rating 
 * @returns {boolean}
 */
function validateRating(rating) {
  const parsed = parseInt(rating);
  return !isNaN(parsed) && parsed >= 1 && parsed <= 5;
}

/**
 * Sanitizar string para SQL LIKE query
 * @param {string} str 
 * @returns {string}
 */
function escapeLikeString(str) {
  if (!str) return '';
  return str.replace(/[%_\\]/g, '\\$&');
}

/**
 * Validar email básico
 * @param {string} email 
 * @returns {boolean}
 */
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

module.exports = {
  getPagination,
  validateRating,
  escapeLikeString,
  validateEmail
};
