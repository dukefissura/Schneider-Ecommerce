const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

/**
 * Blocklist de tokens JWT revogados (logout, etc).
 * O campo `jti` (JWT ID) identifica unicamente cada token emitido.
 * `expiresAt` espelha a expiração do próprio JWT — usado para limpar
 * registros antigos sem precisar manter tokens já expirados para sempre.
 */
const RevokedToken = sequelize.define('RevokedToken', {
  jti: {
    type: DataTypes.STRING,
    primaryKey: true,
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
}, {
  tableName: 'revoked_tokens',
  timestamps: false,
});

module.exports = RevokedToken;
