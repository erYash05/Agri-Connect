const mongoose = require("mongoose");

const LogisticsRequestSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    serviceType: { type: String, enum: ["logistics", "quality_verification", "collection", "onboarding"], default: "logistics" },
    fee: Number,
    adminFeeCap: { type: Number, default: 2.5 },
    status: { type: String, enum: ["open", "assigned", "in_transit", "completed", "cancelled"], default: "open" },
    route: { from: String, to: String, distanceKm: Number, optimizedPath: [String] },
    updates: [{ message: String, location: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("LogisticsRequest", LogisticsRequestSchema);
