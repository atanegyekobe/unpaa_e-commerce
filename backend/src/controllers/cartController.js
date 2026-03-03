const { Cart, CartItem, Product, Order, OrderItem, Coupon, sequelize } = require("../models");

const getOrCreateCart = async (userId) => {
  const [cart] = await Cart.findOrCreate({
    where: { UserId: userId, status: "open" },
    defaults: { UserId: userId },
  });
  return cart;
};

const summarizeCart = async (cartId) => {
  const items = await CartItem.findAll({
    where: { CartId: cartId },
    include: [{ model: Product }],
  });

  const totals = items.reduce(
    (acc, item) => {
      const lineTotal = Number(item.unitPrice) * item.quantity;
      acc.subtotal += lineTotal;
      acc.items += item.quantity;
      return acc;
    },
    { subtotal: 0, items: 0 }
  );

  return { items, totals };
};

const getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    const summary = await summarizeCart(cart.id);
    return res.json({ cart, ...summary });
  } catch (error) {
    return next(error);
  }
};

const addItem = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    if (!productId || !quantity) {
      return res.status(400).json({ message: "Missing product or quantity." });
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    // Check stock availability
    if (product.stock <= 0) {
      return res.status(400).json({ message: "Product is out of stock." });
    }

    if (quantity > product.stock) {
      return res.status(400).json({ 
        message: `Only ${product.stock} item(s) available in stock.` 
      });
    }

    const cart = await getOrCreateCart(req.user.id);
    const existing = await CartItem.findOne({
      where: { CartId: cart.id, ProductId: productId },
    });

    // Check if adding more would exceed stock
    const totalQuantity = existing ? existing.quantity + Number(quantity) : Number(quantity);
    if (totalQuantity > product.stock) {
      return res.status(400).json({ 
        message: `Only ${product.stock} item(s) available. Currently have ${existing?.quantity || 0} in cart.` 
      });
    }

    if (existing) {
      await existing.update({ quantity: totalQuantity });
    } else {
      await CartItem.create({
        CartId: cart.id,
        ProductId: productId,
        quantity,
        unitPrice: product.price,
      });
    }

    const summary = await summarizeCart(cart.id);
    return res.status(201).json({ cart, ...summary });
  } catch (error) {
    return next(error);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const item = await CartItem.findByPk(req.params.id, {
      include: [Product],
    });
    if (!item) {
      return res.status(404).json({ message: "Cart item not found." });
    }

    // Check stock availability
    if (quantity > item.Product.stock) {
      return res.status(400).json({ 
        message: `Only ${item.Product.stock} item(s) available in stock.` 
      });
    }

    if (quantity <= 0) {
      await item.destroy();
    } else {
      await item.update({ quantity });
    }

    const summary = await summarizeCart(item.CartId);
    return res.json({ ...summary });
  } catch (error) {
    return next(error);
  }
};

const removeItem = async (req, res, next) => {
  try {
    const item = await CartItem.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Cart item not found." });
    }

    const cartId = item.CartId;
    await item.destroy();
    const summary = await summarizeCart(cartId);
    return res.json({ cartId, ...summary });
  } catch (error) {
    return next(error);
  }
};

const checkout = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const cart = await getOrCreateCart(req.user.id);
    
    // First, lock the cart items without include
    const cartItems = await CartItem.findAll({
      where: { CartId: cart.id },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (cartItems.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: "Cart is empty." });
    }

    // Load product IDs and lock products separately
    const productIds = cartItems.map(item => item.ProductId);
    const products = await Product.findAll({
      where: { id: productIds },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    // Create a map for easy product lookup
    const productMap = {};
    products.forEach(p => {
      productMap[p.id] = p;
    });

    let total = cartItems.reduce(
      (acc, item) => acc + Number(item.unitPrice) * item.quantity,
      0
    );

    // Apply coupon if provided
    let couponId = null;
    let discount = 0;
    if (req.body.couponId) {
      const coupon = await Coupon.findByPk(req.body.couponId, { transaction });
      
      if (!coupon) {
        await transaction.rollback();
        return res.status(400).json({ message: "Invalid coupon." });
      }

      // Validate coupon
      if (coupon.status !== "active") {
        await transaction.rollback();
        return res.status(400).json({ message: "Coupon is not active." });
      }

      const now = new Date();
      if (coupon.startDate && new Date(coupon.startDate) > now) {
        await transaction.rollback();
        return res.status(400).json({ message: "Coupon is not yet valid." });
      }

      if (coupon.endDate && new Date(coupon.endDate) < now) {
        await transaction.rollback();
        return res.status(400).json({ message: "Coupon has expired." });
      }

      if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        await transaction.rollback();
        return res.status(400).json({ message: "Coupon usage limit reached." });
      }

      if (coupon.minPurchase && total < coupon.minPurchase) {
        await transaction.rollback();
        return res.status(400).json({ 
          message: `Minimum purchase of $${coupon.minPurchase} required.` 
        });
      }

      // Calculate discount
      if (coupon.type === "percentage") {
        discount = (total * coupon.value) / 100;
        if (coupon.maxDiscount && discount > coupon.maxDiscount) {
          discount = coupon.maxDiscount;
        }
      } else if (coupon.type === "fixed") {
        discount = coupon.value;
      }

      discount = Math.min(discount, total);
      total = total - discount;
      couponId = coupon.id;

      // Increment usage count
      await coupon.update(
        { usageCount: coupon.usageCount + 1 },
        { transaction }
      );
    }

    const order = await Order.create(
      {
        UserId: req.user.id,
        total,
        shippingAddress: req.body.shippingAddress ?? null,
        billingAddress: req.body.billingAddress ?? null,
        CouponId: couponId,
      },
      { transaction }
    );

    for (const item of cartItems) {
      await OrderItem.create(
        {
          OrderId: order.id,
          ProductId: item.ProductId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          price: item.unitPrice,
        },
        { transaction }
      );

      const product = productMap[item.ProductId];
      if (product) {
        const newStock = Math.max(product.stock - item.quantity, 0);
        await product.update(
          { stock: newStock },
          { transaction }
        );

        // Check if product hit zero stock and log alert
        if (newStock === 0 && product.stock > 0) {
          console.warn(`🚨 ZERO STOCK ALERT: "${product.name}" is now out of stock!`);
          // TODO: Send email to admin
          // TODO: Store alert in database for dashboard
          // sendEmailToAdmin({
          //   subject: `🚨 Zero Stock Alert: ${product.name}`,
          //   body: `Product "${product.name}" has reached zero stock and needs immediate restock.`,
          //   productId: product.id,
          //   productName: product.name,
          //   sku: product.sku
          // });
        }
      }
    }

    await CartItem.destroy({ where: { CartId: cart.id }, transaction });
    await cart.update({ status: "converted" }, { transaction });

    const freshCart = await Cart.create(
      { UserId: req.user.id },
      { transaction }
    );

    await transaction.commit();
    return res.status(201).json({ order, cart: freshCart });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  checkout,
};
