const Chat = require("../models/Chat");
const Notification = require("../models/Notification");
const Review = require("../models/Review");
const User = require("../models/User");

async function getChat(roomId) {
  return Chat.findOne({ roomId }).populate("messages.sender", "name role");
}

async function sendMessage(userId, payload) {
  const chat = await Chat.findOneAndUpdate(
    { roomId: payload.roomId },
    {
      $setOnInsert: { roomId: payload.roomId, participants: payload.participants || [userId] },
      $addToSet: { participants: userId },
      $push: { messages: { sender: userId, text: payload.text, attachments: payload.attachments || [] } },
    },
    { new: true, upsert: true }
  );
  return chat.messages[chat.messages.length - 1];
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
