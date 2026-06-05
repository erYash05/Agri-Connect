const express = require("express");
const controller = require("../controllers/uploadController");
const { protect } = require("../middleware/authMiddleware");
const { requireFields } = require("../middleware/validate");

const router = express.Router();
router.post("/intent", protect, requireFields(["fileName"]), controller.createUploadIntent);

module.exports = router;
