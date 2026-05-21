const express = require("express");
const router = express.Router();
const { signUpUser, signInUser, signOutUser } = require("../controllers/authController");

router.post("/signup", signUpUser);
router.post("/signin", signInUser);
router.post("/signout", signOutUser);

module.exports = router;
