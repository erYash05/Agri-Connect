const asyncHandler = require("../utils/asyncHandler");
const Dispute = require("../models/Dispute");
const Order = require("../models/Order");

exports.createDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.create({ ...req.body, raisedBy: req.user._id });
  await Order.findByIdAndUpdate(req.body.order, { status: "disputed" });
  res.status(201).json(dispute);
});

exports.listDisputes = asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { raisedBy: req.user._id };
  res.json(await Dispute.find(filter).sort({ createdAt: -1 }).populate("order raisedBy assignedAdmin"));
});

exports.updateDispute = asyncHandler(async (req, res) => {
  res.json(await Dispute.findByIdAndUpdate(req.params.disputeId, req.body, { new: true, runValidators: true }));
});
