const Order = require("../models/Order");
const Escrow = require("../models/Escrow");
const LogisticsRequest = require("../models/LogisticsRequest");

function listOrders(user) {
  const filter = user.role === "admin" ? {} : { $or: [{ farmer: user._id }, { buyer: user._id }, { serviceProvider: user._id }] };
  return Order.find(filter).sort({ createdAt: -1 }).populate("cropListing farmer buyer serviceProvider");
}

function getOrder(orderId) {
  return Order.findById(orderId).populate("cropListing farmer buyer serviceProvider bid");
}

async function addTrackingEvent(orderId, payload) {
  const order = await Order.findByIdAndUpdate(
    orderId,
    { status: payload.status, $push: { "delivery.trackingEvents": { label: payload.label, at: new Date(), location: payload.location } } },
    { new: true, runValidators: true }
  );
  if (payload.logisticsRequestId) {
    await LogisticsRequest.findByIdAndUpdate(payload.logisticsRequestId, {
      status: payload.logisticsStatus,
      $push: { updates: { message: payload.label, location: payload.location } },
    });
  }
  return order;
}

async function invoice(orderId) {
  const order = await getOrder(orderId);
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
