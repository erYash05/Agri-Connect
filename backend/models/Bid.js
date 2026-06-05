const mongoose = require("mongoose");

const BidSchema = new mongoose.Schema(
  {
    cropListing: { type: mongoose.Schema.Types.ObjectId, ref: "CropListing", required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    pricePerQuintal: { type: Number, required: true },
    quantityQuintal: { type: Number, required: true },
    message: String,
    status: { type: String, enum: ["pending", "countered", "accepted", "rejected", "expired"], default: "pending" },
    history: [{ by: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, pricePerQuintal: Number, message: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bid", BidSchema);
