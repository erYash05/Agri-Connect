const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");
const Order = require("../models/Order");
const Dispute = require("../models/Dispute");
const CropListing = require("../models/CropListing");
const Escrow = require("../models/Escrow");
const { ResolveDisputeCommand } = require("../commands");

exports.analytics = asyncHandler(async (req, res) => {
  const [totalFarmers, activeBuyers, tradeVolume, openDisputes, fraudFlags, escrowHeld] = await Promise.all([
    User.countDocuments({ role: "farmer" }),
    User.countDocuments({ role: "buyer", isActive: true }),
    Order.aggregate([{ $group: { _id: null, total: { $sum: "$totalAmount" } } }]),
    Dispute.countDocuments({ status: { $in: ["open", "under_review"] } }),
    CropListing.countDocuments({ fraudFlags: { $exists: true, $ne: [] } }),
    Escrow.aggregate([{ $match: { status: { $in: ["funded", "held", "disputed"] } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
  ]);

  res.json({
    totalFarmers,
    activeBuyers,
    tradeVolume: tradeVolume[0]?.total || 0,
    openDisputes,
    fraudFlags,
    escrowHeld: escrowHeld[0]?.total || 0,
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  res.json(await User.find(filter).sort({ createdAt: -1 }).limit(100).select("-password -refreshTokens"));
});

exports.updateUser = asyncHandler(async (req, res) => {
  res.json(await User.findByIdAndUpdate(req.params.userId, req.body, { new: true, runValidators: true }).select("-password -refreshTokens"));
});

exports.resolveDispute = asyncHandler(async (req, res) => {
  res.json(await new ResolveDisputeCommand({ disputeId: req.params.disputeId, resolution: req.body.resolution }).execute());
});
