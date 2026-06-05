const mongoose = require("mongoose");

const BuyerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    businessName: { type: String, required: true },
    gstin: String,
    procurementCrops: [String],
    monthlyCapacityQuintals: Number,
    escrowLimit: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BuyerProfile", BuyerProfileSchema);
