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
  if (crop.farmer.toString() === buyerId.toString()) {
    throw makeError("Farmers cannot place a bid on their own crop", 400);
  }
  const pricePerQuintal = Number(payload.pricePerQuintal);
  const quantityQuintal = Number(payload.quantityQuintal || crop.quantityQuintal);
  if (pricePerQuintal <= 0 || quantityQuintal <= 0) throw makeError("Invalid bid amount or quantity", 400);
  const created = await bidRepo.create({
    cropListing: crop._id,
    farmer: crop.farmer,
    buyer: buyerId,
    pricePerQuintal,
    quantityQuintal,
    message: payload.message,
    history: [{ by: buyerId, pricePerQuintal, message: payload.message }],
  });
  return Bid.findById(created._id).populate("cropListing buyer farmer", "commodity variety name email trustScore");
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

async function counterBid(bidId, payload, user) {
  const bid = await Bid.findById(bidId).populate("cropListing");
  if (!bid) throw makeError("Bid not found", 404);
  const isFarmer = bid.farmer.toString() === user._id.toString();
  const isBuyer = bid.buyer.toString() === user._id.toString();
  if (user.role !== "admin" && !isFarmer && !isBuyer) {
    throw makeError("Not authorized to counter this bid", 403);
  }
  if (["accepted", "rejected", "expired"].includes(bid.status)) {
    throw makeError(`Cannot counter a ${bid.status} bid`, 400);
  }
  const pricePerQuintal = Number(payload.pricePerQuintal);
  if (!pricePerQuintal || pricePerQuintal <= 0) throw makeError("Valid counter price is required", 400);
  if (payload.quantityQuintal && Number(payload.quantityQuintal) > 0) {
    bid.quantityQuintal = Number(payload.quantityQuintal);
  }
  bid.pricePerQuintal = pricePerQuintal;
  bid.message = payload.message || `Counter offer: Rs ${pricePerQuintal}/q`;
  bid.status = isFarmer ? "countered" : "pending";
  bid.history.push({ by: user._id, pricePerQuintal, message: bid.message });
  await bid.save();
  return Bid.findById(bid._id).populate("cropListing buyer farmer", "commodity variety name email trustScore");
}

async function acceptBid(bidId, user) {
  const bid = await Bid.findById(bidId).populate("cropListing");
  if (!bid || !bid.cropListing) throw makeError("Bid not found", 404);
  const isFarmer = bid.farmer.toString() === user._id.toString();
  const isBuyer = bid.buyer.toString() === user._id.toString();
  if (user.role !== "admin") {
    if (bid.status === "pending" && !isFarmer) {
      throw makeError("Only the listing farmer can accept a buyer bid", 403);
    }
    if (bid.status === "countered" && !isBuyer && !isFarmer) {
      throw makeError("Only the buyer or farmer can accept this counter offer", 403);
    }
    if (!isFarmer && !isBuyer) {
      throw makeError("Not authorized to accept this bid", 403);
    }
  }
  if (bid.status === "accepted") throw makeError("Bid has already been accepted", 400);
  if (bid.status === "rejected" || bid.status === "expired") {
    throw makeError(`Bid is already ${bid.status}`, 400);
  }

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
    delivery: {
      pickupAddress: [bid.cropListing.location?.village, bid.cropListing.location?.district].filter(Boolean).join(", ") || "Farm gate",
      trackingEvents: [{ label: "Order created from accepted bid", at: new Date(), location: "Marketplace" }],
    },
  });
  await CropListing.findByIdAndUpdate(bid.cropListing._id, { status: "reserved" });
  await Notification.create([
    {
      user: bid.buyer,
      type: "offer",
      title: "Bid accepted — Order created",
      body: `Order ${order.orderNo} created for Rs ${totalAmount.toLocaleString()}. Proceed to fund escrow.`,
      data: { order: order._id, cropListing: bid.cropListing._id },
    },
    {
      user: bid.farmer,
      type: "offer",
      title: "Order created",
      body: `Order ${order.orderNo} created for Rs ${totalAmount.toLocaleString()}.`,
      data: { order: order._id, cropListing: bid.cropListing._id },
    },
  ]);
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
  order.delivery = order.delivery || {};
  order.delivery.trackingEvents = order.delivery.trackingEvents || [];
  order.delivery.trackingEvents.push({ label: "Buyer deposit held in escrow", at: new Date(), location: "Escrow Vault" });
  await order.save();
  await Notification.create({
    user: order.farmer,
    type: "escrow",
    title: "Escrow funded by buyer",
    body: `Buyer funded Rs ${Number(order.totalAmount || 0).toLocaleString()} for order ${order.orderNo}.`,
    data: { order: order._id },
  });
  return { escrow, order };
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
  const updatedOrder = await Order.findByIdAndUpdate(
    orderId,
    {
      status: "completed",
      $push: { "delivery.trackingEvents": { label: "Delivery confirmed & escrow released to farmer", at: new Date(), location: "Escrow Vault" } },
    },
    { new: true }
  );
  if (order.cropListing) {
    await CropListing.findByIdAndUpdate(order.cropListing, { status: "sold" });
  }
  await Notification.create({
    user: order.farmer,
    type: "escrow",
    title: "Payment released!",
    body: `Rs ${Number(existingEscrow.amount || 0).toLocaleString()} released for order ${order.orderNo}.`,
    data: { order: order._id },
  });
  return { escrow, order: updatedOrder };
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
    provider: payload.provider || undefined,
    serviceType: payload.serviceType || "logistics",
    fee: Number(payload.fee || payload.quotedFee || 0),
    route: {
      from: payload.from || payload.pickupLocation || order.delivery?.pickupAddress || "Farm gate",
      to: payload.to || payload.dropLocation || order.delivery?.dropAddress || "Buyer destination",
    },
    status: "assigned",
  });
  const update = {
    status: "logistics_assigned",
    $push: {
      "delivery.trackingEvents": {
        label: payload.provider ? "Logistics provider assigned" : "Dispatch / pickup scheduled",
        at: new Date(),
        location: request.route.from,
      },
    },
  };
  if (payload.provider) update.serviceProvider = payload.provider;
  if (payload.dropLocation || payload.to) update["delivery.dropAddress"] = payload.dropLocation || payload.to;
  const updatedOrder = await Order.findByIdAndUpdate(orderId, update, { new: true });
  return { request, order: updatedOrder };
}

module.exports = {
  listCrops,
  getCrop,
  createCrop,
  listBids,
  createBid,
  counterBid,
  listConnections,
  sendConnectionRequest,
  respondConnectionRequest,
  acceptBid,
  fundEscrow,
  releaseEscrow,
  refundEscrow,
  assignLogistics,
};
