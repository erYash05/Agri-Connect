const mongoose = require("mongoose");

const ConnectionRequestSchema = new mongoose.Schema(
  {
    cropListing: { type: mongoose.Schema.Types.ObjectId, ref: "CropListing", required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: String,
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending", index: true },
    roomId: String,
  },
  { timestamps: true }
);

ConnectionRequestSchema.index({ cropListing: 1, buyer: 1 }, { unique: true });

module.exports = mongoose.model("ConnectionRequest", ConnectionRequestSchema);
