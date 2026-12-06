const asyncHandler = require("../utils/asyncHandler");
const Dispute = require("../models/Dispute");
const Order = require("../models/Order");

exports.createDispute = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.body.order);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  const uid = req.user._id.toString();
  const isParticipant =
    req.user.role === "admin" ||
    [order.farmer, order.buyer, order.serviceProvider].some((p) => p && p.toString() === uid);
  if (!isParticipant) {
    res.status(403);
    throw new Error("Not authorized to raise a dispute for this order");
  }
  const dispute = await Dispute.create({
    order: order._id,
    reason: req.body.reason,
    evidence: Array.isArray(req.body.evidence) ? req.body.evidence.slice(0, 5) : [],
    raisedBy: req.user._id,
  });
  await Order.findByIdAndUpdate(order._id, { status: "disputed" });
  res.status(201).json(dispute);
});

exports.listDisputes = asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { raisedBy: req.user._id };
  res.json(await Dispute.find(filter).sort({ createdAt: -1 }).populate("order raisedBy assignedAdmin", "orderNo name email role"));
});

exports.updateDispute = asyncHandler(async (req, res) => {
  const safeUpdate = {};
  if (["open", "under_review", "resolved", "rejected"].includes(req.body.status)) safeUpdate.status = req.body.status;
  if (typeof req.body.resolution === "string") safeUpdate.resolution = req.body.resolution;
  if (req.body.assignedAdmin) safeUpdate.assignedAdmin = req.body.assignedAdmin;

  const dispute = await Dispute.findByIdAndUpdate(req.params.disputeId, safeUpdate, { new: true, runValidators: true });
  if (!dispute) {
    res.status(404);
    throw new Error("Dispute not found");
  }
  res.json(dispute);
});
