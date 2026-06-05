const express = require("express");
const controller = require("../controllers/smartController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/farmer-recommendations", protect, authorize("farmer", "admin"), controller.farmerRecommendations);
router.post("/fraud-scan/:listingId", protect, authorize("admin"), controller.fraudScan);
router.get("/price-prediction", protect, controller.pricePrediction);
router.post("/route-optimization", protect, authorize("serviceProvider", "admin", "buyer"), controller.optimizeRoute);

module.exports = router;
