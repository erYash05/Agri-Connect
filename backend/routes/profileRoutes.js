const express = require("express");
const controller = require("../controllers/profileController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/me", protect, controller.getMe);
router.patch("/me", protect, controller.updateMe);
router.put("/me/profile", protect, controller.upsertProfile);
router.post("/me/kyc", protect, controller.submitKyc);

module.exports = router;
