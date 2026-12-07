const express = require("express");
const controller = require("../controllers/warehouseController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/receipts", protect, controller.listReceipts);
router.post("/receipts", protect, authorize("warehousePartner", "financePartner", "admin"), controller.createReceipt);
router.get("/financing-requests", protect, controller.listFinancingRequests);
router.post("/financing-requests", protect, authorize("farmer", "financePartner", "admin"), controller.createFinancingRequest);
router.patch("/financing-requests/:requestId", protect, authorize("financePartner", "admin"), controller.reviewFinancingRequest);
router.post("/deferred-selling-calculator", protect, controller.deferredSellingCalculator);

module.exports = router;
