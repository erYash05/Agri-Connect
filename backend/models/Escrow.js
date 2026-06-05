const mongoose = require("mongoose");

const EscrowSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true },
    provider: { type: String, enum: ["razorpay_simulation", "stripe_simulation"], default: "razorpay_simulation" },
    status: { type: String, enum: ["initiated", "funded", "held", "released", "refunded", "disputed"], default: "initiated" },
    transactions: [{ type: { type: String }, amount: Number, status: String, reference: String, at: { type: Date, default: Date.now } }],
    invoiceNo: String,
    receiptUrl: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Escrow", EscrowSchema);
