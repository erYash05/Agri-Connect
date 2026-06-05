const express = require("express");
const controller = require("../controllers/serviceProviderController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/", protect, controller.listProviders);
router.patch("/:profileId/verify", protect, authorize("admin"), controller.verifyProvider);
router.patch("/fee-cap", protect, authorize("admin"), controller.setFeeCap);

module.exports = router;
