const { User, Product, Order, OrderItem, Category, Message, Coupon } = require("../models");
const { Op, sequelize } = require("sequelize");

// Low stock threshold - products with stock below this will trigger alerts
const LOW_STOCK_THRESHOLD = 5;
const CRITICAL_STOCK_THRESHOLD = 0; // For critical/out of stock alerts

const summary = async (req, res, next) => {
  try {
    const [users, products, orders] = await Promise.all([
      User.count(),
      Product.count(),
      Order.count(),
    ]);

    return res.json({ users, products, orders });
  } catch (error) {
    return next(error);
  }
};

// Enhanced analytics endpoint
const analytics = async (req, res, next) => {
  try {
    const { period = "month" } = req.query; // day, week, month, year

    // Calculate date range
    const now = new Date();
    let startDate;
    switch (period) {
      case "day":
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case "week":
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case "year":
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      case "month":
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Revenue statistics
    const [
      totalRevenue,
      periodRevenue,
      orderCount,
      periodOrderCount,
      avgOrderValue,
      pendingOrders,
    ] = await Promise.all([
      Order.sum("total"),
      Order.sum("total", {
        where: { createdAt: { [Op.gte]: startDate } },
      }),
      Order.count(),
      Order.count({ where: { createdAt: { [Op.gte]: startDate } } }),
      Order.findOne({
        attributes: [
          [
            Order.sequelize.fn("AVG", Order.sequelize.col("total")),
            "avgValue",
          ],
        ],
      }),
      Order.count({ where: { status: "pending" } }),
    ]);

    // Customer statistics
    const [totalCustomers, newCustomers, activeCustomers] = await Promise.all([
      User.count({ where: { role: "customer" } }),
      User.count({
        where: {
          role: "customer",
          createdAt: { [Op.gte]: startDate },
        },
      }),
      Order.count({
        distinct: true,
        col: "UserId",
        where: { createdAt: { [Op.gte]: startDate } },
      }),
    ]);

    // Product performance - top selling products (simplified)
    let topProducts = [];
    try {
      topProducts = await OrderItem.findAll({
        attributes: [
          "ProductId",
          [Order.sequelize.fn("SUM", Order.sequelize.col("quantity")), "totalSold"],
          [
            Order.sequelize.fn(
              "SUM",
              Order.sequelize.literal(`"OrderItem"."quantity" * "OrderItem"."unit_price"`)
            ),
            "totalRevenue",
          ],
        ],
        include: [
          {
            model: Product,
            attributes: ["id", "name", "imageUrl"],
          },
        ],
        where: {
          createdAt: { [Op.gte]: startDate },
        },
        group: ["ProductId", "Product.id"],
        subQuery: false,
        order: [[Order.sequelize.literal("totalRevenue"), "DESC"]],
        limit: 5,
      });
    } catch (err) {
      console.warn("Top products query failed:", err.message);
      topProducts = [];
    }

    // Category performance (simplified)
    let categoryPerformance = [];
    try {
      categoryPerformance = await OrderItem.findAll({
        attributes: [
          [Order.sequelize.fn("SUM", Order.sequelize.col("quantity")), "totalSold"],
          [
            Order.sequelize.fn(
              "SUM",
              Order.sequelize.literal(`"OrderItem"."quantity" * "OrderItem"."unit_price"`)
            ),
            "totalRevenue",
          ],
        ],
        include: [
          {
            model: Product,
            attributes: ["CategoryId"],
            include: [
              {
                model: Category,
                attributes: ["id", "name"],
              },
            ],
          },
        ],
        where: {
          createdAt: { [Op.gte]: startDate },
        },
        group: ["Product.CategoryId"],
        subQuery: false,
        order: [[Order.sequelize.literal("totalRevenue"), "DESC"]],
      });
    } catch (err) {
      console.warn("Category performance query failed:", err.message);
      categoryPerformance = [];
    }

    // Message/Support statistics
    const [openMessages, totalMessages] = await Promise.all([
      Message.count({ where: { status: "open" } }),
      Message.count(),
    ]);

    // Coupon usage
    const [activeCoupons, usedCoupons] = await Promise.all([
      Coupon.count({ where: { status: "active" } }),
      Coupon.sum("usageCount"),
    ]);

    // Recent orders for timeline
    const recentOrders = await Order.findAll({
      limit: 10,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          attributes: ["name", "email"],
        },
      ],
    });

    // Low stock alerts
    const lowStockProducts = await Product.findAll({
      where: {
        stock: { [Op.lte]: LOW_STOCK_THRESHOLD },
        status: "active",
      },
      include: [
        {
          model: Category,
          attributes: ["id", "name"],
        },
      ],
      order: [["stock", "ASC"]],
      limit: 10,
    });

    const criticalStockProducts = lowStockProducts.filter(
      (p) => p.stock === CRITICAL_STOCK_THRESHOLD
    );

    res.json({
      revenue: {
        total: totalRevenue || 0,
        period: periodRevenue || 0,
        avgOrderValue: avgOrderValue?.dataValues?.avgValue || 0,
      },
      orders: {
        total: orderCount,
        period: periodOrderCount,
        pending: pendingOrders,
      },
      customers: {
        total: totalCustomers,
        new: newCustomers,
        active: activeCustomers,
      },
      products: {
        topSelling: topProducts,
        categoryPerformance,
        lowStock: lowStockProducts,
        critical: criticalStockProducts,
      },
      support: {
        openMessages,
        totalMessages,
      },
      coupons: {
        active: activeCoupons,
        totalUsed: usedCoupons || 0,
      },
      recentOrders,
      period,
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return next(error);
  }
};

// Get low stock products for alerts
const getLowStockAlerts = async (req, res, next) => {
  try {
    const lowStockProducts = await Product.findAll({
      where: {
        stock: { [Op.lte]: LOW_STOCK_THRESHOLD },
        status: "active",
      },
      include: [
        {
          model: Category,
          attributes: ["id", "name"],
        },
      ],
      order: [["stock", "ASC"]],
    });

    const criticalStockProducts = lowStockProducts.filter(
      (p) => p.stock === CRITICAL_STOCK_THRESHOLD
    );
    const warningStockProducts = lowStockProducts.filter(
      (p) => p.stock > CRITICAL_STOCK_THRESHOLD && p.stock <= LOW_STOCK_THRESHOLD
    );

    return res.json({
      lowStock: {
        critical: criticalStockProducts,
        warning: warningStockProducts,
        threshold: LOW_STOCK_THRESHOLD,
        count: lowStockProducts.length,
      },
    });
  } catch (error) {
    console.error("Low stock alert error:", error);
    return next(error);
  }
};

module.exports = {
  summary,
  analytics,
  getLowStockAlerts,
};
