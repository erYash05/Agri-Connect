const mongoose = require("mongoose");

const CropListingSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    commodity: { type: String, required: true, index: true },
    variety: String,
    quantityQuintal: { type: Number, required: true },
    grade: { type: String, default: "A" },
    moisturePercent: Number,
    expectedPrice: { type: Number, required: true },
    media: [{ url: String, type: { type: String, enum: ["image", "video"], default: "image" } }],
    location: {
      village: String,
      district: String,
      state: { type: String, default: "Madhya Pradesh" },
      coordinates: { lat: Number, lng: Number },
    },
    harvestWindow: { from: Date, to: Date },
    status: { type: String, enum: ["draft", "active", "reserved", "sold", "expired"], default: "active", index: true },
    fraudFlags: [{ code: String, note: String, severity: { type: String, enum: ["low", "medium", "high"], default: "low" } }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("CropListing", CropListingSchema);
