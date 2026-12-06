const User = require("../models/User");
const FarmerProfile = require("../models/FarmerProfile");
const BuyerProfile = require("../models/BuyerProfile");
const ServiceProviderProfile = require("../models/ServiceProviderProfile");

function profileModelForRole(role) {
  if (role === "farmer") return FarmerProfile;
  if (role === "buyer") return BuyerProfile;
  if (role === "serviceProvider") return ServiceProviderProfile;
  return null;
}

async function getMe(userId) {
  const user = await User.findById(userId).select("-password -refreshTokens");
  const Model = profileModelForRole(user.role);
  const profile = Model ? await Model.findOne({ user: user._id }) : null;
  return { user, profile };
}

async function updateMe(userId, payload) {
  const safeUpdate = {};
  if (typeof payload.name === "string" && payload.name.trim()) safeUpdate.name = payload.name.trim();
  if (typeof payload.phone === "string" && payload.phone.trim()) safeUpdate.phone = payload.phone.trim();
  if (payload.location && typeof payload.location === "object") safeUpdate.location = payload.location;
  if (payload.language === "en" || payload.language === "hi") safeUpdate.language = payload.language;

  return User.findByIdAndUpdate(userId, safeUpdate, { new: true, runValidators: true }).select("-password -refreshTokens");
}

async function upsertProfile(user, payload) {
  const Model = profileModelForRole(user.role);
  if (!Model) {
    const error = new Error("This role does not have a role profile.");
    error.statusCode = 400;
    throw error;
  }
  const cleanPayload = { ...payload };
  delete cleanPayload._id;
  delete cleanPayload.user;
  delete cleanPayload.verificationStatus;
  return Model.findOneAndUpdate({ user: user._id }, { ...cleanPayload, user: user._id }, { upsert: true, new: true, runValidators: true });
}

async function submitKyc(userId, payload) {
  const safeKyc = {
    aadhaarUrl: payload.aadhaarUrl,
    panUrl: payload.panUrl,
    notes: payload.notes,
    status: "pending",
  };
  return User.findByIdAndUpdate(
    userId,
    { kyc: safeKyc },
    { new: true, runValidators: true }
  ).select("-password -refreshTokens");
}

module.exports = { getMe, updateMe, upsertProfile, submitKyc };
