const crypto = require("crypto");
const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, unique: true, index: true },
    cropListing: { type: mongoose.Schema.Types.ObjectId, ref: "CropListing", required: true },
    bid: { type: mongoose.Schema.Types.ObjectId, ref: "Bid" },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    serviceProvider: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    quantityQuintal: Number,
    pricePerQuintal: Number,
    totalAmount: Number,
    status: {
      type: String,
      enum: ["created", "escrow_funded", "logistics_assigned", "picked_up", "delivered", "verified", "completed", "disputed", "cancelled"],
      default: "created",
      index: true,
    },
    delivery: { pickupAddress: String, dropAddress: String, eta: Date, trackingEvents: [{ label: String, at: Date, location: String }] },
  },
  { timestamps: true }
);

OrderSchema.pre("save", function assignOrderNo(next) {
  if (!this.orderNo) {
    this.orderNo = `AGR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  }
  next();
});

module.exports = mongoose.model("Order", OrderSchema);
