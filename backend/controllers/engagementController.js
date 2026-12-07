const asyncHandler = require("../utils/asyncHandler");
const engagementService = require("../services/engagementService");

exports.getChat = asyncHandler(async (req, res) => {
  res.json((await engagementService.getChat(req.params.roomId)) || { roomId: req.params.roomId, messages: [] });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const { message, participants } = await engagementService.sendMessage(req.user._id, req.body);
  const io = req.app.get("io");
  if (io && req.body.roomId) {
    io.to(req.body.roomId).emit("chat:message", message);
    const senderId = String(req.user._id);
    (participants || []).forEach((pid) => {
      if (String(pid) !== senderId) {
        io.to(`user:${pid}`).emit("notification:new", {
          type: "offer",
          title: `New message from ${req.user.name || "Participant"}`,
          body: req.body.text || "Sent an attachment in negotiation room.",
          data: { roomId: req.body.roomId },
          createdAt: new Date(),
        });
      }
    });
  }
  res.status(201).json(message);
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
