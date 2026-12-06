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

function makeError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function listCrops(query = {}) {
  const filter = { status: query.status || "active" };
  if (query.commodity) filter.commodity = new RegExp(escapeRegex(query.commodity), "i");
  if (query.district) filter["location.district"] = new RegExp(escapeRegex(query.district), "i");
  if (query.grade) filter.grade = new RegExp(`^${escapeRegex(query.grade)}$`, "i");
  if (query.maxMoisture !== undefined && query.maxMoisture !== "") {
    const maxMoisture = Number(query.maxMoisture);
    if (!Number.isNaN(maxMoisture)) filter.moisturePercent = { $lte: maxMoisture };
  }
  if (query.farmer) filter.farmer = query.farmer;
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { commodity: pattern },
      { variety: pattern },
      { "location.district": pattern },
      { "location.village": pattern },
    ];
  }
  return cropRepo.find(filter, { limit: Number(query.limit) || 50, populate: "farmer" });
}

function getCrop(id) {
  return CropListing.findById(id).populate("farmer", "name phone location trustScore rating kyc");
}

function createCrop(farmerId, payload) {
  const cleanPayload = {
    farmer: farmerId,
    commodity: payload.commodity,
    variety: payload.variety,
    quantityQuintal: Number(payload.quantityQuintal),
    grade: payload.grade || "A",
    moisturePercent: payload.moisturePercent !== undefined ? Number(payload.moisturePercent) : undefined,
    expectedPrice: Number(payload.expectedPrice),
    media: Array.isArray(payload.media) ? payload.media.slice(0, 6) : [],
    location: payload.location,
    harvestWindow: payload.harvestWindow,
    status: "active",
  };
  return cropRepo.create(cleanPayload);
}

async function listBids(user, query = {}) {
  const filter = user.role === "admin" ? {} : { $or: [{ farmer: user._id }, { buyer: user._id }] };
  if (query.cropListing) filter.cropListing = query.cropListing;
  return Bid.find(filter).sort({ createdAt: -1 }).limit(50).populate("cropListing buyer farmer", "commodity variety name email trustScore");
}

async function createBid(buyerId, payload) {
  const crop = await CropListing.findById(payload.cropListing);
  if (!crop) throw makeError("Crop listing not found", 404);
  if (crop.status !== "active") throw makeError("Bids are only allowed on active crop listings", 400);
  const pricePerQuintal = Number(payload.pricePerQuintal);
  const quantityQuintal = Number(payload.quantityQuintal);
  if (pricePerQuintal <= 0 || quantityQuintal <= 0) throw makeError("Invalid bid amount or quantity", 400);
  return bidRepo.create({
    cropListing: crop._id,
    farmer: crop.farmer,
    buyer: buyerId,
    pricePerQuintal,
    quantityQuintal,
    message: payload.message,
    history: [{ by: buyerId, pricePerQuintal, message: payload.message }],
  });
}

async function listConnections(user) {
  const filter = user.role === "admin" ? {} : { $or: [{ farmer: user._id }, { buyer: user._id }] };
  return ConnectionRequest.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("cropListing buyer farmer", "commodity variety name location trustScore");
}

async function sendConnectionRequest(buyerId, payload) {
  const crop = await CropListing.findById(payload.cropListing);
  if (!crop) throw makeError("Crop listing not found", 404);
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

async function respondConnectionRequest(requestId, status, user) {
  if (!["accepted", "rejected"].includes(status)) throw makeError("Invalid connection status", 400);
  const request = await ConnectionRequest.findById(requestId);
  if (!request) throw makeError("Connection request not found", 404);
  if (user.role !== "admin" && request.farmer.toString() !== user._id.toString()) {
    throw makeError("Not authorized to respond to this connection request", 403);
  }
  request.status = status;
  await request.save();
  await Notification.create({
    user: request.buyer,
    type: "connection",
    title: `Connection ${status}`,
    body: status === "accepted" ? "The farmer accepted your connection request." : "The farmer rejected your connection request.",
    data: { cropListing: request.cropListing, roomId: request.roomId },
  });
  return request;
}

async function acceptBid(bidId, user) {
  const bid = await Bid.findById(bidId).populate("cropListing");
  if (!bid || !bid.cropListing) throw makeError("Bid not found", 404);
  if (user.role !== "admin" && bid.farmer.toString() !== user._id.toString()) {
    throw makeError("Only the listing farmer can accept this bid", 403);
  }
  if (bid.status === "accepted") throw makeError("Bid has already been accepted", 400);

  bid.status = "accepted";
  await bid.save();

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

async function fundEscrow(orderId, user) {
  const order = await Order.findById(orderId);
  if (!order) throw makeError("Order not found", 404);
  if (user.role !== "admin" && order.buyer.toString() !== user._id.toString()) {
    throw makeError("Only the order buyer can fund escrow", 403);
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

async function releaseEscrow(orderId, user) {
  const order = await Order.findById(orderId);
  if (!order) throw makeError("Order not found", 404);

  const isAdmin = user.role === "admin";
  const isBuyer = order.buyer.toString() === user._id.toString();
  const isFarmer = order.farmer.toString() === user._id.toString();

  if (!isAdmin && !isBuyer && !isFarmer) {
    throw makeError("Not authorized for this order escrow", 403);
  }
  if (isFarmer && !isAdmin && !["delivered", "verified"].includes(order.status)) {
    throw makeError("Escrow can only be released after buyer delivery confirmation or admin verification", 400);
  }
  if (isBuyer && !isAdmin && !["escrow_funded", "logistics_assigned", "picked_up", "delivered", "verified"].includes(order.status)) {
    throw makeError("Escrow must be funded before release", 400);
  }

  const existingEscrow = await Escrow.findOne({ order: orderId });
  if (!existingEscrow) throw makeError("Escrow record not found", 404);
  if (existingEscrow.status === "released") throw makeError("Escrow has already been released", 400);

  const escrow = await Escrow.findOneAndUpdate(
    { order: orderId },
    { status: "released", $push: { transactions: { type: "release", amount: existingEscrow.amount, status: "success", reference: `REL-${Date.now()}` } } },
    { new: true }
  );
  await Order.findByIdAndUpdate(orderId, { status: "completed" });
  return escrow;
}

async function refundEscrow(orderId, reason = "Refund issued after mediation") {
  const existing = await Escrow.findOne({ order: orderId });
  if (!existing) throw makeError("Escrow record not found", 404);
  const escrow = await Escrow.findOneAndUpdate(
    { order: orderId },
    { status: "refunded", $push: { transactions: { type: "refund", status: "success", reference: `REF-${Date.now()}`, amount: existing.amount } } },
    { new: true }
  );
  await Order.findByIdAndUpdate(orderId, { status: "cancelled", $push: { "delivery.trackingEvents": { label: reason, at: new Date() } } });
  return escrow;
}

async function assignLogistics(orderId, payload, user) {
  const order = await Order.findById(orderId);
  if (!order) throw makeError("Order not found", 404);
  const isParticipant =
    user.role === "admin" ||
    order.buyer.toString() === user._id.toString() ||
    order.farmer.toString() === user._id.toString();
  if (!isParticipant) {
    throw makeError("Not authorized to assign logistics for this order", 403);
  }
  const request = await LogisticsRequest.create({
    order: orderId,
    provider: payload.provider,
    pickupLocation: payload.pickupLocation,
    dropLocation: payload.dropLocation,
    quotedFee: payload.quotedFee,
    status: "assigned",
  });
  await Order.findByIdAndUpdate(orderId, { serviceProvider: payload.provider, status: "logistics_assigned" });
  return request;
}

module.exports = {
  listCrops,
  getCrop,
  createCrop,
  listBids,
  createBid,
  listConnections,
  sendConnectionRequest,
  respondConnectionRequest,
  acceptBid,
  fundEscrow,
  releaseEscrow,
  refundEscrow,
  assignLogistics,
};
