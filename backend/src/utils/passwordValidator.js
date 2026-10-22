/**
 * Password Validation Utilities
 * Enforces strong password policies
 *
 * As mensagens vao direto para a tela (cadastro, redefinicao, troca de
 * senha): em portugues e dizendo o que falta, nao o nome da regra.
 */

const CONSTANTS = require('./constants');

/**
 * Validate password strength
 * Requirements:
 * - Minimum 10 characters
 * - At least 1 uppercase letter (A-Z)
 * - At least 1 lowercase letter (a-z)
 * - At least 1 number (0-9)
 * - At least 1 special character (!@#$%^&*)
 * 
 * @param {string} password - Password to validate
 * @returns {Object} { valid: boolean, message: string }
 */
function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return {
      valid: false,
      message: 'Informe a senha.'
    };
  }

  // Check minimum length
  if (password.length < CONSTANTS.PASSWORD_MIN_LENGTH) {
    return {
      valid: false,
      message: `A senha precisa ter pelo menos ${CONSTANTS.PASSWORD_MIN_LENGTH} caracteres.`
    };
  }

  // Check for uppercase letter
  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      message: 'A senha precisa de pelo menos uma letra maiúscula (A-Z).'
    };
  }

  // Check for lowercase letter
  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      message: 'A senha precisa de pelo menos uma letra minúscula (a-z).'
    };
  }

  // Check for number
  if (!/[0-9]/.test(password)) {
    return {
      valid: false,
      message: 'A senha precisa de pelo menos um número (0-9).'
    };
  }

  // Check for special character
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return {
      valid: false,
      message: 'A senha precisa de pelo menos um símbolo, como ! @ # $ % & *.'
    };
  }

  return {
    valid: true,
    message: 'Senha forte.'
  };
}

/**
 * Get password strength indicator
 * @param {string} password - Password to evaluate
 * @returns {string} strength level: 'weak', 'fair', 'good', 'strong'
 */
function getPasswordStrength(password) {
  if (!password) return 'weak';

  let strength = 0;

  // Length
  if (password.length >= 10) strength++;
  if (password.length >= 14) strength++;
  if (password.length >= 18) strength++;

  // Character variety
  if (/[a-z]/.test(password)) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength++;

  // Return strength level
  if (strength <= 2) return 'weak';
  if (strength <= 4) return 'fair';
  if (strength <= 6) return 'good';
  return 'strong';
}

module.exports = {
  validatePassword,
  getPasswordStrength
};
