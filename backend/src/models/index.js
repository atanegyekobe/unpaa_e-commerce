const sequelize = require("../config/database");
const createUser = require("./User");
const createCategory = require("./Category");
const createProduct = require("./Product");
const createProductVariant = require("./ProductVariant");
const createCart = require("./Cart");
const createCartItem = require("./CartItem");
const createOrder = require("./Order");
const createOrderItem = require("./OrderItem");
const createOrderNotification = require("./OrderNotification");
const createCoupon = require("./Coupon");
const createMessage = require("./Message");
const createMessageReply = require("./MessageReply");

const User = createUser(sequelize);
const Category = createCategory(sequelize);
const Product = createProduct(sequelize);
const ProductVariant = createProductVariant(sequelize);
const Cart = createCart(sequelize);
const CartItem = createCartItem(sequelize);
const Order = createOrder(sequelize);
const OrderItem = createOrderItem(sequelize);
const OrderNotification = createOrderNotification(sequelize);
const Coupon = createCoupon(sequelize);
const Message = createMessage(sequelize);
const MessageReply = createMessageReply(sequelize);

Category.hasMany(Product, { foreignKey: { allowNull: false } });
Product.belongsTo(Category);

Product.hasMany(ProductVariant, { 
  foreignKey: { allowNull: false }, 
  onDelete: "CASCADE" 
});
ProductVariant.belongsTo(Product);

User.hasOne(Cart);
Cart.belongsTo(User);

Cart.hasMany(CartItem, { onDelete: "CASCADE" });
CartItem.belongsTo(Cart);
Product.hasMany(CartItem);
CartItem.belongsTo(Product);

User.hasMany(Order);
Order.belongsTo(User);
Order.hasMany(OrderItem, { onDelete: "CASCADE" });
OrderItem.belongsTo(Order);
Product.hasMany(OrderItem);
OrderItem.belongsTo(Product);

User.hasMany(OrderNotification);
OrderNotification.belongsTo(User);
Order.hasMany(OrderNotification, { onDelete: "CASCADE" });
OrderNotification.belongsTo(Order);

// Coupon associations
Order.belongsTo(Coupon, { foreignKey: { allowNull: true } });
Coupon.hasMany(Order);

// Message and MessageReply associations
User.hasMany(Message);
Message.belongsTo(User);
Message.hasMany(MessageReply, { onDelete: "CASCADE" });
MessageReply.belongsTo(Message);
MessageReply.belongsTo(User); // author of the reply (customer or admin)

module.exports = {
  sequelize,
  User,
  Category,
  Product,
  ProductVariant,
  Cart,
  CartItem,
  Order,
  OrderItem,
  OrderNotification,
  Coupon,
  Message,
  MessageReply,
};
