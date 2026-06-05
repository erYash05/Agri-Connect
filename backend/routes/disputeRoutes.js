const express = require("express");
const controller = require("../controllers/disputeController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { requireFields } = require("../middleware/validate");

const router = express.Router();
router.get("/", protect, controller.listDisputes);
router.post("/", protect, requireFields(["order", "reason"]), controller.createDispute);
router.patch("/:disputeId", protect, authorize("admin"), controller.updateDispute);

module.exports = router;
