const crypto = require("crypto");
const mongoose = require("mongoose");

const WarehouseReceiptSchema = new mongoose.Schema(
  {
    receiptNo: { type: String, unique: true, index: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    warehousePartner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    commodity: String,
    quantityQuintal: Number,
    grade: String,
    storageStart: Date,
    storageEnd: Date,
    storageCharges: Number,
    marketValue: Number,
    financingEligibility: { eligible: Boolean, maxAmount: Number, lender: String, status: { type: String, default: "not_requested" } },
    timeline: [{ label: String, at: Date }],
  },
  { timestamps: true }
);

WarehouseReceiptSchema.pre("save", function assignReceiptNo(next) {
  if (!this.receiptNo) {
    this.receiptNo = `WRS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  }
  next();
});

module.exports = mongoose.model("WarehouseReceipt", WarehouseReceiptSchema);
