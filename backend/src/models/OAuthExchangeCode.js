const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

/**
 * Código de troca de curtíssima duração usado no fluxo de login social
 * (Google/Facebook). Evita colocar o JWT diretamente na URL de redirect —
 * o token nunca aparece em logs de servidor, histórico do navegador ou
 * cabeçalhos Referer. O frontend troca este código pelo JWT real via
 * POST /api/auth/exchange (corpo da requisição, não a URL).
 */
const OAuthExchangeCode = sequelize.define('OAuthExchangeCode', {
  code: {
    type: DataTypes.STRING,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  used: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'oauth_exchange_codes',
  timestamps: false,
});

module.exports = OAuthExchangeCode;
