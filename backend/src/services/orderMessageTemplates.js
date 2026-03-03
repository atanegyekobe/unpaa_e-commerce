const formatStatus = (status) =>
  status
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const templates = {
  pending: (order) => ({
    subject: `Order ${order.id.slice(0, 8)} received`,
    content:
      "Thanks for your order! We have received it and will confirm payment shortly.",
  }),
  paid: (order) => ({
    subject: `Payment confirmed for order ${order.id.slice(0, 8)}`,
    content:
      "Your payment has been confirmed. We are preparing your items for processing.",
  }),
  processing: (order) => ({
    subject: `Order ${order.id.slice(0, 8)} is being processed`,
    content:
      "Your order is now being processed. We will notify you when it is ready for delivery or pickup.",
  }),
  delivery_pickup: (order) => ({
    subject: `Order ${order.id.slice(0, 8)} ready for delivery/pickup`,
    content:
      "Your order is ready for delivery or pickup. Please check your account for tracking or pickup details.",
  }),
  fulfilled: (order) => ({
    subject: `Order ${order.id.slice(0, 8)} fulfilled`,
    content:
      "Your order has been completed. Thank you for shopping with us!",
  }),
  cancelled: (order) => ({
    subject: `Order ${order.id.slice(0, 8)} cancelled`,
    content:
      "Your order has been cancelled. If this is unexpected, please contact support.",
  }),
};

const buildOrderStatusMessage = (status, order) => {
  const builder = templates[status];
  if (!builder) {
    return {
      subject: `Order ${order.id.slice(0, 8)} updated`,
      content: `Your order status is now ${formatStatus(status)}.`,
    };
  }

  return builder(order);
};

module.exports = {
  buildOrderStatusMessage,
};
