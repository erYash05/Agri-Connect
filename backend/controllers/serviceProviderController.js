const asyncHandler = require("../utils/asyncHandler");
const ServiceProviderProfile = require("../models/ServiceProviderProfile");
const User = require("../models/User");

exports.listProviders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.service) filter.services = req.query.service;
  if (req.query.district) filter.operatingDistricts = new RegExp(req.query.district, "i");
  res.json(await ServiceProviderProfile.find(filter).populate("user", "name phone location trustScore rating kyc"));
});

exports.verifyProvider = asyncHandler(async (req, res) => {
  const profile = await ServiceProviderProfile.findByIdAndUpdate(
    req.params.profileId,
    { verificationStatus: req.body.status || "verified", serviceFeePercent: Math.min(Number(req.body.serviceFeePercent || 2.5), 2.5) },
    { new: true, runValidators: true }
  );
  if (profile?.user) await User.findByIdAndUpdate(profile.user, { "kyc.status": "verified" });
  res.json(profile);
});

exports.setFeeCap = asyncHandler(async (req, res) => {
  const serviceFeePercent = Math.min(Number(req.body.serviceFeePercent), 2.5);
  res.json(await ServiceProviderProfile.updateMany({}, { serviceFeePercent }));
});
