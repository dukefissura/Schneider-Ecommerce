const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

/**
 * Pedido de "avise-me quando chegar". Guarda só o e-mail e o produto; o
 * registro é apagado quando o aviso sai, quando a pessoa cancela pelo link
 * do e-mail ou depois de 6 meses sem o produto voltar (PrivacyService).
 * Tabela criada pelo sync() do boot.
 */
const AvisoDeEstoque = sequelize.define('AvisoDeEstoque', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  productId: { type: DataTypes.INTEGER, allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false },
  // Link de cancelamento: quem tem o e-mail cancela sem entrar na conta.
  token: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'stock_alerts',
  timestamps: false,
  indexes: [{ unique: true, fields: ['productId', 'email'] }],
});

module.exports = AvisoDeEstoque;
