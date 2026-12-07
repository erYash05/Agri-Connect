const asyncHandler = require("../utils/asyncHandler");
const orderService = require("../services/orderService");

exports.listOrders = asyncHandler(async (req, res) => {
  res.json(await orderService.listOrders(req.user));
});

exports.getOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getOrder(req.params.orderId, req.user);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  res.json(order);
});

exports.addTrackingEvent = asyncHandler(async (req, res) => {
  const order = await orderService.addTrackingEvent(req.params.orderId, req.body, req.user);
  const io = req.app.get("io");
  if (io && order) {
    io.to(`user:${order.farmer}`).emit("order:updated", order);
    io.to(`user:${order.buyer}`).emit("order:updated", order);
    if (order.serviceProvider) io.to(`user:${order.serviceProvider}`).emit("order:updated", order);
    io.to(`user:${order.farmer}`).emit("notification:new", {
      type: "delivery",
      title: "Delivery status updated",
      body: `Order ${order.orderNo} is now ${order.status}.`,
      data: { order: order._id },
      createdAt: new Date(),
    });
    io.to(`user:${order.buyer}`).emit("notification:new", {
      type: "delivery",
      title: "Delivery status updated",
      body: `Order ${order.orderNo} is now ${order.status}.`,
      data: { order: order._id },
      createdAt: new Date(),
    });
  }
  res.json(order);
});

exports.invoice = asyncHandler(async (req, res) => {
  res.json(await orderService.invoice(req.params.orderId, req.user));
});
