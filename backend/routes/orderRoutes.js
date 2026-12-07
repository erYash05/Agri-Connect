const express = require("express");
const controller = require("../controllers/orderController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/", protect, controller.listOrders);
router.get("/:orderId", protect, controller.getOrder);
router.get("/:orderId/invoice", protect, controller.invoice);
router.post("/:orderId/tracking", protect, authorize("serviceProvider", "buyer", "farmer", "admin"), controller.addTrackingEvent);

module.exports = router;
