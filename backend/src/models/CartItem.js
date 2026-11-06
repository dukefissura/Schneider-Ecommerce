const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

/**
 * Item do carrinho salvo no servidor.
 *
 * Guarda SO produto e quantidade — nunca preco. O preco e lido do catalogo a
 * cada leitura do carrinho (CartController.getCart): um preco gravado aqui
 * envelheceria e viraria mais um valor monetario para o cliente adulterar.
 *
 * `updatedAt` e o relogio do e-mail de carrinho abandonado.
 */
const CartItem = sequelize.define('CartItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  productId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
  },
}, {
  tableName: 'cart_items',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['userId', 'productId'] },
  ],
});

module.exports = CartItem;
