const express = require("express");
const controller = require("../controllers/engagementController");
const { protect } = require("../middleware/authMiddleware");
const { requireFields } = require("../middleware/validate");

const router = express.Router();
router.get("/chats/:roomId", protect, controller.getChat);
router.post("/chats/messages", protect, requireFields(["roomId"]), controller.sendMessage);
router.get("/notifications", protect, controller.listNotifications);
router.patch("/notifications/:notificationId/read", protect, controller.markNotificationRead);
router.post("/reviews", protect, requireFields(["target", "rating"]), controller.createReview);

module.exports = router;
