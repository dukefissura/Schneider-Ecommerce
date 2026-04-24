const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const StoreSetting = sequelize.define('StoreSetting', {
  key: { type: DataTypes.STRING(80), primaryKey: true },
  value: { type: DataTypes.TEXT, allowNull: true },
}, { tableName: 'StoreSettings', timestamps: false });

module.exports = StoreSetting;
