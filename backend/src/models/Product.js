const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Category = require('./Category');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  image: {
    type: DataTypes.STRING,
  },
  stock: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  // Estoque minimo para o alerta de reposicao; null = padrao da loja
  // (StockService.ESTOQUE_MINIMO_PADRAO). Coluna criada no boot (server.js).
  minStock: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
  },
  categoryId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'categories',
      key: 'id',
    },
  },
  sku: {
    type: DataTypes.STRING,
    unique: true,
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  // ── Preço "De/Por" (riscado) ──────────────────────────────────────────────
  compareAtPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: null,
  },
  // ── Desconto PIX por produto (null = usa configuração da loja) ────────────
  pixDiscountPercent: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    defaultValue: null,
  },
  // ── Parcelamento por produto ──────────────────────────────────────────────
  maxInstallments: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null,
  },
  installmentFeePercent: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    defaultValue: 0,
    comment: '0 = sem juros; ex: 2.5 = 2,5% a.m.',
  },
  // ── Tag / Badge promocional ───────────────────────────────────────────────
  promoLabel: {
    type: DataTypes.STRING(50),
    allowNull: true,
    defaultValue: null,
    comment: 'Ex: PROMOÇÃO, NOVO, OFERTA, LANÇAMENTO',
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
  tableName: 'products',
  timestamps: true,
});

Product.belongsTo(Category, { foreignKey: 'categoryId' });
Category.hasMany(Product, { foreignKey: 'categoryId' });

module.exports = Product;
