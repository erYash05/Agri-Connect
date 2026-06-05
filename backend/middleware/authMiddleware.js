const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const asyncHandler = require("../utils/asyncHandler");

const protect = asyncHandler(async (req, res, next) => {
  const bearer = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.split(" ")[1] : null;
  const token = bearer || req.cookies?.jwt;

  if (!token) {
    res.status(401);
    throw new Error("Authentication required");
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  req.user = await User.findById(decoded.id).select("-password -refreshTokens");
  if (!req.user) {
    res.status(401);
    throw new Error("User no longer exists");
  }
  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    res.status(403);
    return next(new Error("Role is not allowed for this action"));
  }
  next();
};

module.exports = { protect, authorize };
