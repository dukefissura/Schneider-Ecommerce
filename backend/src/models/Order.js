const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');
const Product = require('./Product');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  orderNumber: {
    type: DataTypes.STRING,
    unique: true,
  },
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled'),
    defaultValue: 'pending',
  },
  // Valor dos itens antes de desconto e frete (calculado no servidor).
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  // Desconto aplicado pelo cupom, se houver.
  discount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  // Frete cobrado — sempre derivado do ShippingMethod no servidor,
  // nunca aceito do corpo da requisicao.
  shippingCost: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  // Nome do metodo de entrega escolhido (ou 'pickup' para retirada).
  shippingMethod: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  shippingMethodId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  // Cupom usado — necessario para devolver o uso no cancelamento.
  couponId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  totalPrice: {
    type: DataTypes.DECIMAL(10, 2),
  },
  shippingAddress: {
    type: DataTypes.TEXT,
  },
  paymentStatus: {
    type: DataTypes.ENUM('pending', 'completed', 'failed'),
    defaultValue: 'pending',
  },
  paymentMethod: {
    type: DataTypes.STRING,
  },
  stripePaymentId: {
    type: DataTypes.STRING,
  },
  trackingCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  trackingUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'orders',
  timestamps: true,
});

module.exports = Order;
