const { Order, OrderItem, Product, OrderNotification, User } = require("../models");
const { buildOrderStatusMessage } = require("../services/orderMessageTemplates");

const list = async (req, res, next) => {
  try {
    const where = req.user.role === "admin" ? {} : { UserId: req.user.id };
    const orders = await Order.findAll({
      where,
      include: [
        { model: User },
        { model: OrderItem, include: [{ model: Product }] },
      ],
      order: [["createdAt", "DESC"]],
    });
    console.log("Orders fetched:", orders.length, "orders");
    if (orders.length > 0) {
      console.log("First order User data:", orders[0].User);
    }
    return res.json({ orders });
  } catch (error) {
    console.error("Order list error:", error);
    return next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, include: [{ model: Product }] }],
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (req.user.role !== "admin" && order.UserId !== req.user.id) {
      return res.status(403).json({ message: "Access denied." });
    }

    return res.json({ order });
  } catch (error) {
    return next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    const validStatuses = [
      "pending",
      "paid",
      "processing",
      "delivery_pickup",
      "fulfilled",
      "cancelled",
    ];

    if (req.body.status && !validStatuses.includes(req.body.status)) {
      return res.status(400).json({ message: "Invalid status." });
    }

    const nextStatus = req.body.status ?? order.status;
    const previousStatus = order.status;

    await order.update({ status: nextStatus });

    if (nextStatus !== previousStatus) {
      try {
        const template = buildOrderStatusMessage(nextStatus, order);
        await OrderNotification.create({
          status: nextStatus,
          subject: template.subject,
          content: template.content,
          UserId: order.UserId,
          OrderId: order.id,
        });
      } catch (messageError) {
        console.error("Failed to create order status message:", messageError);
      }
    }

    return res.json({ order });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  list,
  getById,
  updateStatus,
};
