const express = require("express");
const controller = require("../controllers/marketplaceController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { requireFields } = require("../middleware/validate");

const router = express.Router();
router.get("/crops", controller.listCrops);
router.get("/crops/:cropId", controller.getCrop);
router.post("/crops", protect, authorize("farmer"), requireFields(["commodity", "quantityQuintal", "expectedPrice"]), controller.createCrop);
router.post("/connections", protect, authorize("buyer"), requireFields(["cropListing"]), controller.sendConnectionRequest);
router.post("/connections/:requestId/respond", protect, authorize("farmer"), requireFields(["status"]), controller.respondConnectionRequest);
router.post("/bids", protect, authorize("buyer"), requireFields(["cropListing", "farmer", "pricePerQuintal", "quantityQuintal"]), controller.createBid);
router.post("/bids/:bidId/accept", protect, authorize("farmer"), controller.acceptBid);
router.post("/orders/:orderId/escrow/fund", protect, authorize("buyer"), controller.fundEscrow);
router.post("/orders/:orderId/escrow/release", protect, authorize("farmer", "admin"), controller.releaseEscrow);
router.post("/orders/:orderId/escrow/refund", protect, authorize("admin"), controller.refundEscrow);
router.post("/orders/:orderId/logistics", protect, authorize("admin", "buyer", "farmer"), controller.assignLogistics);

module.exports = router;
