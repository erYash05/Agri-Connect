const BaseRepository = require("../repositories/baseRepository");
const CropListing = require("../models/CropListing");
const Bid = require("../models/Bid");
const Order = require("../models/Order");
const Escrow = require("../models/Escrow");
const LogisticsRequest = require("../models/LogisticsRequest");
const ConnectionRequest = require("../models/ConnectionRequest");
const Notification = require("../models/Notification");

const cropRepo = new BaseRepository(CropListing);
const bidRepo = new BaseRepository(Bid);

function listCrops(query) {
  const filter = { status: "active" };
  if (query.commodity) filter.commodity = new RegExp(query.commodity, "i");
  if (query.district) filter["location.district"] = new RegExp(query.district, "i");
  return cropRepo.find(filter, { limit: Number(query.limit) || 50, populate: "farmer" });
}

function getCrop(id) {
  return CropListing.findById(id).populate("farmer", "name phone location trustScore rating kyc");
}

function createCrop(farmerId, payload) {
  return cropRepo.create({ ...payload, farmer: farmerId });
}

function createBid(buyerId, payload) {
  return bidRepo.create({ ...payload, buyer: buyerId, history: [{ by: buyerId, pricePerQuintal: payload.pricePerQuintal, message: payload.message }] });
}

async function sendConnectionRequest(buyerId, payload) {
  const crop = await CropListing.findById(payload.cropListing);
  if (!crop) {
    const error = new Error("Crop listing not found");
    error.statusCode = 404;
    throw error;
  }
  const roomId = `crop:${crop._id}:buyer:${buyerId}`;
  const request = await ConnectionRequest.findOneAndUpdate(
    { cropListing: crop._id, buyer: buyerId },
    { cropListing: crop._id, buyer: buyerId, farmer: crop.farmer, message: payload.message, roomId, status: "pending" },
    { new: true, upsert: true, runValidators: true }
  );
  await Notification.create({
    user: crop.farmer,
    type: "connection",
    title: "New buyer request",
    body: payload.message || "A buyer wants to connect for this crop.",
    data: { cropListing: crop._id, buyer: buyerId, roomId },
  });
  return request;
}

async function respondConnectionRequest(requestId, status) {
  const request = await ConnectionRequest.findByIdAndUpdate(requestId, { status }, { new: true });
  if (request) {
    await Notification.create({
      user: request.buyer,
      type: "connection",
      title: `Connection ${status}`,
      body: status === "accepted" ? "The farmer accepted your connection request." : "The farmer rejected your connection request.",
      data: { cropListing: request.cropListing, roomId: request.roomId },
    });
  }
  return request;
}

async function acceptBid(bidId) {
  const bid = await Bid.findByIdAndUpdate(bidId, { status: "accepted" }, { new: true }).populate("cropListing");
  if (!bid || !bid.cropListing) {
    const error = new Error("Bid not found");
    error.statusCode = 404;
    throw error;
  }
  const totalAmount = bid.pricePerQuintal * bid.quantityQuintal;
  const order = await Order.create({
    cropListing: bid.cropListing._id,
    bid: bid._id,
    farmer: bid.farmer,
    buyer: bid.buyer,
    quantityQuintal: bid.quantityQuintal,
    pricePerQuintal: bid.pricePerQuintal,
    totalAmount,
  });
  await CropListing.findByIdAndUpdate(bid.cropListing._id, { status: "reserved" });
  return order;
}

async function fundEscrow(orderId) {
  const order = await Order.findById(orderId);
  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }
  const escrow = await Escrow.findOneAndUpdate(
    { order: order._id },
    {
      buyer: order.buyer,
      farmer: order.farmer,
      amount: order.totalAmount,
      status: "funded",
      invoiceNo: `INV-${order.orderNo}`,
      $push: { transactions: { type: "deposit", amount: order.totalAmount, status: "success", reference: `SIM-${Date.now()}` } },
    },
    { new: true, upsert: true, runValidators: true }
  );
  order.status = "escrow_funded";
  await order.save();
  return escrow;
}

async function releaseEscrow(orderId) {
  const escrow = await Escrow.findOneAndUpdate(
    { order: orderId },
    { status: "released", $push: { transactions: { type: "release", status: "success", reference: `REL-${Date.now()}` } } },
    { new: true }
  );
  if (!escrow) {
    const error = new Error("Escrow record not found");
    error.statusCode = 404;
    throw error;
  }
  await Order.findByIdAndUpdate(orderId, { status: "completed" });
  return escrow;
}

async function refundEscrow(orderId, reason = "Refund issued after mediation") {
  const existing = await Escrow.findOne({ order: orderId });
  if (!existing) {
    const error = new Error("Escrow record not found");
    error.statusCode = 404;
    throw error;
  }
  const escrow = await Escrow.findOneAndUpdate(
    { order: orderId },
    { status: "refunded", $push: { transactions: { type: "refund", status: "success", reference: `REF-${Date.now()}`, amount: existing.amount } } },
    { new: true }
  );
  await Order.findByIdAndUpdate(orderId, { status: "cancelled", $push: { "delivery.trackingEvents": { label: reason, at: new Date() } } });
  return escrow;
}

async function assignLogistics(orderId, payload) {
  const order = await Order.findById(orderId);
  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }
  const request = await LogisticsRequest.create({ order: orderId, ...payload, status: "assigned" });
  await Order.findByIdAndUpdate(orderId, { serviceProvider: payload.provider, status: "logistics_assigned" });
  return request;
}

module.exports = {
  listCrops,
  getCrop,
  createCrop,
  createBid,
  sendConnectionRequest,
  respondConnectionRequest,
  acceptBid,
  fundEscrow,
  releaseEscrow,
  refundEscrow,
  assignLogistics,
};
