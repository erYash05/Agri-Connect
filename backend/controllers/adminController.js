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
  const safeUpdate = {};
  if (typeof req.body.isActive === "boolean") safeUpdate.isActive = req.body.isActive;
  if (req.body.trustScore !== undefined) {
    safeUpdate.trustScore = Math.max(0, Math.min(100, Number(req.body.trustScore)));
  }
  if (req.body.kyc && typeof req.body.kyc === "object" && ["pending", "verified", "rejected"].includes(req.body.kyc.status)) {
    safeUpdate["kyc.status"] = req.body.kyc.status;
    if (typeof req.body.kyc.notes === "string") safeUpdate["kyc.notes"] = req.body.kyc.notes;
  }
  if (typeof req.body.name === "string" && req.body.name.trim()) safeUpdate.name = req.body.name.trim();

  const updated = await User.findByIdAndUpdate(req.params.userId, safeUpdate, { new: true, runValidators: true }).select("-password -refreshTokens");
  if (!updated) {
    res.status(404);
    throw new Error("User not found");
  }
  res.json(updated);
});

exports.resolveDispute = asyncHandler(async (req, res) => {
  const dispute = await new ResolveDisputeCommand({
    disputeId: req.params.disputeId,
    resolution: req.body.resolution || "Resolved by admin mediation",
  }).execute();
  if (!dispute) {
    res.status(404);
    throw new Error("Dispute not found");
  }
  res.json(dispute);
});
