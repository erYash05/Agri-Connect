const mongoose = require("mongoose");

const DisputeSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedAdmin: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reason: String,
    evidence: [{ url: String, type: String }],
    status: { type: String, enum: ["open", "under_review", "resolved", "rejected"], default: "open" },
    resolution: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Dispute", DisputeSchema);
