const express = require("express");
const controller = require("../controllers/marketplaceController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { requireFields } = require("../middleware/validate");

const router = express.Router();
router.get("/crops", controller.listCrops);
router.get("/crops/:cropId", controller.getCrop);
router.post("/crops", protect, authorize("farmer"), requireFields(["commodity", "quantityQuintal", "expectedPrice"]), controller.createCrop);
router.get("/connections", protect, controller.listConnections);
router.post("/connections", protect, authorize("buyer"), requireFields(["cropListing"]), controller.sendConnectionRequest);
router.post("/connections/:requestId/respond", protect, authorize("farmer"), requireFields(["status"]), controller.respondConnectionRequest);
router.get("/bids", protect, controller.listBids);
router.post("/bids", protect, authorize("buyer"), requireFields(["cropListing", "pricePerQuintal", "quantityQuintal"]), controller.createBid);
router.post("/bids/:bidId/counter", protect, authorize("farmer", "buyer", "admin"), requireFields(["pricePerQuintal"]), controller.counterBid);
router.post("/bids/:bidId/accept", protect, authorize("farmer", "buyer", "admin"), controller.acceptBid);
router.post("/orders/:orderId/escrow/fund", protect, authorize("buyer"), controller.fundEscrow);
router.post("/orders/:orderId/escrow/release", protect, authorize("buyer", "farmer", "admin"), controller.releaseEscrow);
router.post("/orders/:orderId/escrow/refund", protect, authorize("admin"), controller.refundEscrow);
router.post("/orders/:orderId/logistics", protect, authorize("admin", "buyer", "farmer"), controller.assignLogistics);

module.exports = router;
