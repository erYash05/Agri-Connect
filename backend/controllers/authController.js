const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/authService");

exports.signUpUser = asyncHandler(async (req, res) => {
  const { user, token, refreshToken } = await authService.register(req.body);
  const io = req.app.get("io");
  if (io) {
    io.emit("auth:userRegistered", {
      userId: user._id,
      role: user.role,
      name: user.name,
      district: user.location?.district,
      at: new Date(),
    });
  }
  authService.setAuthCookie(res, token);
  res.status(201).json({
    user: {
      _id: user._id,
      role: user.role,
      name: user.name,
      email: user.email,
      phone: user.phone,
      location: user.location,
      trustScore: user.trustScore,
    },
    token,
    refreshToken,
  });
});

exports.signInUser = asyncHandler(async (req, res) => {
  const { user, token, refreshToken } = await authService.login(req.body.email, req.body.password);
  authService.setAuthCookie(res, token);
  res.json({
    user: { _id: user._id, role: user.role, name: user.name, email: user.email, trustScore: user.trustScore },
    token,
    refreshToken,
  });
});

exports.signOutUser = asyncHandler(async (req, res) => {
  const refreshToken = req.body?.refreshToken;
  if (refreshToken) {
    await authService.logout(req.user?._id, refreshToken).catch(() => {});
  }
  res.cookie("jwt", "", { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ message: "Session ended safely." });
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const { user, token } = await authService.refresh(req.body.refreshToken);
  authService.setAuthCookie(res, token);
  res.json({ user: { _id: user._id, role: user.role, name: user.name, email: user.email }, token });
});

exports.verifyOtp = (req, res) => {
  res.json({ verified: true, message: "OTP verification simulated for rural onboarding." });
};
