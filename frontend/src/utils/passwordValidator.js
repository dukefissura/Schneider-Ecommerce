/**
 * Password Strength Validator for Frontend
 * Validates password requirements and provides feedback
 */

/**
 * Get password strength level
 * @param {string} password - The password to evaluate
 * @returns {string} - 'weak', 'fair', 'good', or 'strong'
 */
export const getPasswordStrength = (password) => {
  if (!password) return 'weak';

  let strength = 0;
  const requirements = {
    length: password.length >= 10,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
  };

  // Count met requirements
  const metRequirements = Object.values(requirements).filter(Boolean).length;

  if (metRequirements <= 2) {
    strength = 'weak';
  } else if (metRequirements === 3) {
    strength = 'fair';
  } else if (metRequirements === 4) {
    strength = 'good';
  } else if (metRequirements === 5) {
    strength = 'strong';
  }

  return strength;
};

/**
 * Validate password meets all requirements
 * @param {string} password - The password to validate
 * @returns {object} - { valid: boolean, message: string, details: object }
 */
export const validatePassword = (password) => {
  const requirements = {
    length: {
      met: password.length >= 10,
      message: 'Mínimo 10 caracteres',
    },
    uppercase: {
      met: /[A-Z]/.test(password),
      message: 'Pelo menos uma letra maiúscula (A-Z)',
    },
    lowercase: {
      met: /[a-z]/.test(password),
      message: 'Pelo menos uma letra minúscula (a-z)',
    },
    number: {
      met: /[0-9]/.test(password),
      message: 'Pelo menos um número (0-9)',
    },
    special: {
      met: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
      message: 'Pelo menos um caractere especial (!@#$%^&*)',
    },
  };

  const failedRequirements = Object.entries(requirements)
    .filter(([_, req]) => !req.met)
    .map(([_, req]) => req.message);

  if (failedRequirements.length === 0) {
    return {
      valid: true,
      message: 'Senha atende a todos os requisitos',
      details: requirements,
    };
  }

  return {
    valid: false,
    message: failedRequirements.join(', '),
    details: requirements,
  };
};

/**
 * Check if two passwords match
 * @param {string} password1 - First password
 * @param {string} password2 - Second password
 * @returns {boolean} - True if passwords match
 */
export const passwordsMatch = (password1, password2) => {
  return password1 === password2 && password1.length > 0;
};
