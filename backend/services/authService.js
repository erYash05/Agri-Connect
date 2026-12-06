const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");

const PUBLIC_ROLES = new Set(["farmer", "buyer", "serviceProvider", "warehousePartner", "financePartner"]);

function normalizeRole(role) {
  if (role === "provider") return "serviceProvider";
  if (role === "warehouse") return "warehousePartner";
  if (role === "finance") return "financePartner";
  return role;
}

function signAccessToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: "30d" });
}

function signRefreshToken(user) {
  return jwt.sign({ id: user._id }, env.refreshSecret, { expiresIn: "90d" });
}

function setAuthCookie(res, token) {
  const isProd = process.env.NODE_ENV === "production";
  res.cookie("jwt", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "strict" : "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

async function register(payload) {
  const role = normalizeRole(payload.role);
  if (!PUBLIC_ROLES.has(role)) {
    const error = new Error("Invalid or restricted registration role.");
    error.statusCode = 400;
    throw error;
  }
  const existing = await User.findOne({ email: String(payload.email || "").toLowerCase().trim() });
  if (existing) {
    const error = new Error("An account with that email already exists.");
    error.statusCode = 400;
    throw error;
  }
  const normalizedPayload = {
    role,
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    password: payload.password,
    language: payload.language === "hi" ? "hi" : "en",
    location:
      typeof payload.location === "string"
        ? { village: payload.location, district: payload.location, state: "Madhya Pradesh" }
        : payload.location,
  };
  const user = await User.create(normalizedPayload);
  return issueTokens(user);
}

async function login(email, password) {
  const user = await User.findOne({ email: String(email || "").toLowerCase().trim() }).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }
  return issueTokens(user);
}

async function refresh(refreshToken) {
  if (!refreshToken) {
    const error = new Error("Refresh token required.");
    error.statusCode = 401;
    throw error;
  }
  const decoded = jwt.verify(refreshToken, env.refreshSecret);
  const user = await User.findOne({ _id: decoded.id, "refreshTokens.token": refreshToken });
  if (!user) {
    const error = new Error("Invalid refresh token.");
    error.statusCode = 401;
    throw error;
  }
  const token = signAccessToken(user);
  return { user, token };
}

async function logout(userId, refreshToken) {
  if (userId && refreshToken) {
    await User.findByIdAndUpdate(userId, { $pull: { refreshTokens: { token: refreshToken } } });
  } else if (refreshToken) {
    await User.updateOne({ "refreshTokens.token": refreshToken }, { $pull: { refreshTokens: { token: refreshToken } } });
  }
}

async function issueTokens(user) {
  const token = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokens.push({ token: refreshToken });
  await user.save();
  return { user, token, refreshToken };
}

module.exports = { register, login, refresh, logout, setAuthCookie };
