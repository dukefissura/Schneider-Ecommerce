const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ActivityLog = sequelize.define('ActivityLog', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: true },
  action: { type: DataTypes.STRING(100), allowNull: false },
  entity: { type: DataTypes.STRING(60), allowNull: true },
  entityId: { type: DataTypes.INTEGER, allowNull: true },
  detail: { type: DataTypes.TEXT, allowNull: true },
  ip: { type: DataTypes.STRING(45), allowNull: true },
}, { tableName: 'ActivityLogs', timestamps: true, updatedAt: false });

module.exports = ActivityLog;
