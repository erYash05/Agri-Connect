const mongoose = require("mongoose");

const ServiceProviderProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    services: [{ type: String, enum: ["logistics", "quality_verification", "collection", "onboarding"] }],
    serviceFeePercent: { type: Number, default: 2, max: 2.5 },
    verificationStatus: { type: String, enum: ["pending", "verified", "suspended"], default: "pending" },
    documents: [{ name: String, url: String }],
    operatingDistricts: [String],
    completedJobs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ServiceProviderProfile", ServiceProviderProfileSchema);
