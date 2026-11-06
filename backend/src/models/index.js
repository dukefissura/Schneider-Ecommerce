const { sequelize } = require('../config/database');
const User = require('./User');
const Category = require('./Category');
const Product = require('./Product');
const ProductImage = require('./ProductImage');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const Address = require('./Address');
const Review = require('./Review');
const ReviewVote = require('./ReviewVote');
const Favorite = require('./Favorite');
const Coupon = require('./Coupon');
const Notification = require('./Notification');
const ShippingZone = require('./ShippingZone');
const ShippingSetting = require('./ShippingSetting');
const ShippingMethod = require('./ShippingMethod');
const StoreSetting = require('./StoreSetting');
const Banner = require('./Banner');
const ActivityLog = require('./ActivityLog');
const StockMovement = require('./StockMovement');
const RevokedToken = require('./RevokedToken');
const OAuthExchangeCode = require('./OAuthExchangeCode');
const CartItem = require('./CartItem');
const AvisoDeEstoque = require('./AvisoDeEstoque');

// Definir relacionamentos
AvisoDeEstoque.belongsTo(Product, { foreignKey: 'productId', onDelete: 'CASCADE' });

// "Avise-me quando chegar": estoque que sai do zero dispara os avisos.
Product.addHook('afterUpdate', 'avisoDeEstoque', (produto, options) => {
  require('../services/AvisoDeEstoqueService').aoMudarEstoque(produto, options);
});
Product.belongsTo(Category, { foreignKey: 'categoryId' });
Category.hasMany(Product, { foreignKey: 'categoryId' });

Product.hasMany(ProductImage, { foreignKey: 'productId', as: 'images' });
ProductImage.belongsTo(Product, { foreignKey: 'productId' });

Order.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Order, { foreignKey: 'userId' });

OrderItem.belongsTo(Order, { foreignKey: 'orderId' });
OrderItem.belongsTo(Product, { foreignKey: 'productId' });
Order.hasMany(OrderItem, { foreignKey: 'orderId' });

Address.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Address, { foreignKey: 'userId' });

Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Review.belongsTo(Product, { foreignKey: 'productId' });
Product.hasMany(Review, { foreignKey: 'productId' });
User.hasMany(Review, { foreignKey: 'userId' });

ReviewVote.belongsTo(Review, { foreignKey: 'reviewId' });
ReviewVote.belongsTo(User, { foreignKey: 'userId' });
Review.hasMany(ReviewVote, { foreignKey: 'reviewId' });

Favorite.belongsTo(User, { foreignKey: 'userId' });
Favorite.belongsTo(Product, { foreignKey: 'productId' });
User.hasMany(Favorite, { foreignKey: 'userId' });
Product.hasMany(Favorite, { foreignKey: 'productId' });

Notification.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Notification, { foreignKey: 'userId' });

ActivityLog.belongsTo(User, { foreignKey: 'userId', as: 'admin' });
CartItem.belongsTo(Product, { foreignKey: 'productId' });
User.hasMany(CartItem, { foreignKey: 'userId' });

StockMovement.belongsTo(Product, { foreignKey: 'productId' });
Product.hasMany(StockMovement, { foreignKey: 'productId' });

module.exports = {
  sequelize,
  User,
  Category,
  Product,
  ProductImage,
  Order,
  OrderItem,
  Address,
  Review,
  ReviewVote,
  Favorite,
  Coupon,
  Notification,
  ShippingZone,
  ShippingSetting,
  ShippingMethod,
  StoreSetting,
  Banner,
  ActivityLog,
  StockMovement,
  RevokedToken,
  OAuthExchangeCode,
  CartItem,
  AvisoDeEstoque,
};
