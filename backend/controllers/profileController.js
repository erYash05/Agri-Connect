const asyncHandler = require("../utils/asyncHandler");
const profileService = require("../services/profileService");

exports.getMe = asyncHandler(async (req, res) => {
  res.json(await profileService.getMe(req.user._id));
});

exports.updateMe = asyncHandler(async (req, res) => {
  res.json(await profileService.updateMe(req.user._id, req.body));
});

exports.upsertProfile = asyncHandler(async (req, res) => {
  res.json(await profileService.upsertProfile(req.user, req.body));
});

exports.submitKyc = asyncHandler(async (req, res) => {
  res.json(await profileService.submitKyc(req.user._id, req.body));
});
