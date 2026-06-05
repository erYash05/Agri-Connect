const express = require("express");
const controller = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/analytics", protect, authorize("admin"), controller.analytics);
router.get("/users", protect, authorize("admin"), controller.listUsers);
router.patch("/users/:userId", protect, authorize("admin"), controller.updateUser);
router.post("/disputes/:disputeId/resolve", protect, authorize("admin"), controller.resolveDispute);

module.exports = router;
