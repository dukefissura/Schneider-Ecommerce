const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ShippingZone = sequelize.define('ShippingZone', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  cepStart: {
    type: DataTypes.STRING(8),
    allowNull: true
  },
  cepEnd: {
    type: DataTypes.STRING(8),
    allowNull: true
  },
  state: {
    type: DataTypes.STRING(2),
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  estimatedDays: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 7
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'ShippingZones',
  timestamps: true
});

module.exports = ShippingZone;
