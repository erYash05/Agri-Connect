const mongoose = require("mongoose");

const FinancingRequestSchema = new mongoose.Schema(
  {
    receipt: { type: mongoose.Schema.Types.ObjectId, ref: "WarehouseReceipt", required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    financePartner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    requestedAmount: { type: Number, required: true },
    eligibleAmount: Number,
    interestRate: { type: Number, default: 11.5 },
    tenureDays: { type: Number, default: 90 },
    status: { type: String, enum: ["requested", "approved", "rejected", "disbursed", "closed"], default: "requested", index: true },
    decisionNote: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("FinancingRequest", FinancingRequestSchema);
