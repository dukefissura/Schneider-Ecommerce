const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Gera um JWT assinado para o usuário, incluindo um `jti` (JWT ID) único.
 * O jti permite revogação individual de tokens (ex: logout) sem precisar
 * de uma blocklist por usuário — basta registrar o jti revogado.
 *
 * @param {{ id: number, email: string, role: string }} user
 * @returns {string} JWT assinado, válido por 2 horas
 */
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      jti: crypto.randomUUID(),
    },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

module.exports = generateToken;
