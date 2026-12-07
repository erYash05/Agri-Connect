const Order = require("../models/Order");
const Escrow = require("../models/Escrow");
const LogisticsRequest = require("../models/LogisticsRequest");

function makeError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function isOrderParticipant(order, user) {
  if (!user) return false;
  if (user.role === "admin") return true;
  const uid = user._id.toString();
  return [order.farmer, order.buyer, order.serviceProvider].some((p) => p && (p._id || p).toString() === uid);
}

function listOrders(user) {
  const filter = user.role === "admin" ? {} : { $or: [{ farmer: user._id }, { buyer: user._id }, { serviceProvider: user._id }] };
  return Order.find(filter).sort({ createdAt: -1 }).populate("cropListing farmer buyer serviceProvider");
}

async function getOrder(orderId, user) {
  const order = await Order.findById(orderId).populate("cropListing farmer buyer serviceProvider bid");
  if (!order) return null;
  if (user && !isOrderParticipant(order, user)) {
    throw makeError("Not authorized to view this order", 403);
  }
  return order;
}

async function addTrackingEvent(orderId, payload, user) {
  const existing = await Order.findById(orderId);
  if (!existing) throw makeError("Order not found", 404);
  if (user && user.role !== "admin") {
    const uid = user._id.toString();
    const isProvider = existing.serviceProvider?.toString() === uid;
    const isBuyer = existing.buyer?.toString() === uid;
    const isFarmer = existing.farmer?.toString() === uid;
    if (!isProvider && !isBuyer && !isFarmer) {
      throw makeError("Not authorized to update tracking for this order", 403);
    }
    if (isBuyer && payload.status && payload.status !== "delivered") {
      throw makeError("Buyers can only confirm delivery", 403);
    }
    if (isFarmer && !isProvider && payload.status && payload.status !== "picked_up") {
      throw makeError("Farmers can only mark pickup dispatched", 403);
    }
  }
  const update = {
    $push: { "delivery.trackingEvents": { label: payload.label || `Order ${payload.status || "updated"}`, at: new Date(), location: payload.location || "Platform" } },
  };
  if (payload.status) update.status = payload.status;

  const order = await Order.findByIdAndUpdate(orderId, update, { new: true, runValidators: true });
  if (payload.logisticsRequestId) {
    await LogisticsRequest.findByIdAndUpdate(payload.logisticsRequestId, {
      ...(payload.logisticsStatus ? { status: payload.logisticsStatus } : {}),
      $push: { updates: { message: payload.label, location: payload.location } },
    });
  }
  return order;
}

async function invoice(orderId, user) {
  const order = await getOrder(orderId, user);
  if (!order) throw makeError("Order not found", 404);
  const escrow = await Escrow.findOne({ order: orderId });
  return {
    invoiceNo: escrow?.invoiceNo || `INV-${order.orderNo}`,
    orderNo: order.orderNo,
    buyer: order.buyer?.name,
    farmer: order.farmer?.name,
    commodity: order.cropListing?.commodity,
    quantityQuintal: order.quantityQuintal,
    pricePerQuintal: order.pricePerQuintal,
    totalAmount: order.totalAmount,
    escrowStatus: escrow?.status || "not_funded",
    generatedAt: new Date(),
  };
}

module.exports = { listOrders, getOrder, addTrackingEvent, invoice };
