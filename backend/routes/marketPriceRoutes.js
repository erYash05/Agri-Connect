const express = require("express");
const controller = require("../controllers/marketPriceController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/", controller.latest);
router.get("/recommendation", controller.recommendation);
router.post("/sync", protect, authorize("admin"), controller.sync);

module.exports = router;
