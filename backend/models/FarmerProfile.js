const mongoose = require("mongoose");

const FarmerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    farmSizeAcres: Number,
    primaryCrops: [String],
    irrigationType: String,
    bankVerified: { type: Boolean, default: false },
    preferredMandis: [String],
  },
  { timestamps: true }
);

module.exports = mongoose.model("FarmerProfile", FarmerProfileSchema);
