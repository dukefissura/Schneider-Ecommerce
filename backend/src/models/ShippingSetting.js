const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ShippingSetting = sequelize.define('ShippingSetting', {
  key: {
    type: DataTypes.STRING(50),
    primaryKey: true
  },
  value: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
}, {
  tableName: 'ShippingSettings',
  timestamps: false
});

module.exports = ShippingSetting;
