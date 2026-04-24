const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Banner = sequelize.define('Banner', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(150), allowNull: false },
  subtitle: { type: DataTypes.STRING(255), allowNull: true },
  imageUrl: { type: DataTypes.STRING(500), allowNull: false },
  linkUrl: { type: DataTypes.STRING(500), allowNull: true },
  buttonText: { type: DataTypes.STRING(60), allowNull: true },
  position: { type: DataTypes.INTEGER, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
}, { tableName: 'Banners', timestamps: true });

module.exports = Banner;
