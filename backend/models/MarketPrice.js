const mongoose = require("mongoose");

const MarketPriceSchema = new mongoose.Schema(
  {
    commodity: { type: String, required: true, index: true },
    mandi: { type: String, required: true, index: true },
    district: { type: String, index: true },
    state: { type: String, default: "Madhya Pradesh" },
    minPrice: Number,
    maxPrice: Number,
    modalPrice: Number,
    arrivalDate: String,
    raw: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

MarketPriceSchema.index({ commodity: 1, mandi: 1, arrivalDate: 1 }, { unique: true });

module.exports = mongoose.model("MarketPrice", MarketPriceSchema);
