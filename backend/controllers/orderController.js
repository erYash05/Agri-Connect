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
  res.json(await orderService.addTrackingEvent(req.params.orderId, req.body, req.user));
});

exports.invoice = asyncHandler(async (req, res) => {
  res.json(await orderService.invoice(req.params.orderId, req.user));
});
