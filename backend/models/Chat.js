const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    text: String,
    attachments: [{ url: String, type: { type: String, enum: ["image", "file", "voice"], default: "file" } }],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const ChatSchema = new mongoose.Schema(
  {
    roomId: { type: String, unique: true, index: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    cropListing: { type: mongoose.Schema.Types.ObjectId, ref: "CropListing" },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    messages: [MessageSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Chat", ChatSchema);
