const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["connection", "price_alert", "offer", "escrow", "financing", "delivery", "dispute"],
      required: true,
    },
    title: String,
    body: String,
    data: mongoose.Schema.Types.Mixed,
    readAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", NotificationSchema);
