const Chat = require("../models/Chat");
const CropListing = require("../models/CropListing");
const Notification = require("../models/Notification");
const Review = require("../models/Review");
const User = require("../models/User");

async function getChat(roomId) {
  return Chat.findOne({ roomId }).populate("messages.sender", "name role");
}

async function resolveRoomParticipants(userId, payload) {
  const set = new Set([String(userId)]);
  if (Array.isArray(payload.participants)) {
    payload.participants.filter(Boolean).forEach((id) => set.add(String(id)));
  }
  const match = String(payload.roomId || "").match(/^crop:([^:]+):buyer:([^:]+)$/);
  if (match) {
    const [, cropId, buyerId] = match;
    set.add(buyerId);
    try {
      const crop = await CropListing.findById(cropId).select("farmer").lean();
      if (crop?.farmer) set.add(String(crop.farmer));
    } catch {
      // Ignore invalid ObjectId during demo/test rooms
    }
  }
  return Array.from(set);
}

async function sendMessage(userId, payload) {
  const participants = await resolveRoomParticipants(userId, payload);
  const chat = await Chat.findOneAndUpdate(
    { roomId: payload.roomId },
    {
      $setOnInsert: { roomId: payload.roomId },
      $addToSet: { participants: { $each: participants } },
      $push: { messages: { sender: userId, text: payload.text, attachments: payload.attachments || [] } },
    },
    { new: true, upsert: true }
  ).populate("messages.sender", "name role");
  const savedMessage = chat.messages[chat.messages.length - 1];
  return { message: savedMessage, participants: chat.participants };
}

function listNotifications(userId) {
  return Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(100);
}

function markNotificationRead(userId, notificationId) {
  return Notification.findOneAndUpdate({ _id: notificationId, user: userId }, { readAt: new Date() }, { new: true });
}

async function createReview(reviewerId, payload) {
  const review = await Review.create({ ...payload, reviewer: reviewerId });
  const stats = await Review.aggregate([
    { $match: { target: review.target } },
    { $group: { _id: "$target", avg: { $avg: "$rating" } } },
  ]);
  if (stats[0]) await User.findByIdAndUpdate(review.target, { rating: Number(stats[0].avg.toFixed(2)) });
  return review;
}

module.exports = { getChat, sendMessage, listNotifications, markNotificationRead, createReview };
