const express = require("express");
const { signUpUser, signInUser, signOutUser, refreshToken, verifyOtp } = require("../controllers/authController");

const router = express.Router();
router.post("/signup", signUpUser);
router.post("/signin", signInUser);
router.post("/refresh", refreshToken);
router.post("/signout", signOutUser);
router.post("/otp/verify", verifyOtp);

module.exports = router;
