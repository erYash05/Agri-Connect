const asyncHandler = require("../utils/asyncHandler");
const engagementService = require("../services/engagementService");

exports.getChat = asyncHandler(async (req, res) => {
  res.json((await engagementService.getChat(req.params.roomId)) || { roomId: req.params.roomId, messages: [] });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  res.status(201).json(await engagementService.sendMessage(req.user._id, req.body));
});

exports.listNotifications = asyncHandler(async (req, res) => {
  res.json(await engagementService.listNotifications(req.user._id));
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  res.json(await engagementService.markNotificationRead(req.user._id, req.params.notificationId));
});

exports.createReview = asyncHandler(async (req, res) => {
  res.status(201).json(await engagementService.createReview(req.user._id, req.body));
});
