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
  return User.findByIdAndUpdate(userId, payload, { new: true, runValidators: true }).select("-password -refreshTokens");
}

async function upsertProfile(user, payload) {
  const Model = profileModelForRole(user.role);
  if (!Model) {
    const error = new Error("This role does not have a role profile.");
    error.statusCode = 400;
    throw error;
  }
  return Model.findOneAndUpdate({ user: user._id }, { ...payload, user: user._id }, { upsert: true, new: true, runValidators: true });
}

async function submitKyc(userId, payload) {
  return User.findByIdAndUpdate(
    userId,
    { kyc: { ...payload, status: "pending" } },
    { new: true, runValidators: true }
  ).select("-password -refreshTokens");
}

module.exports = { getMe, updateMe, upsertProfile, submitKyc };
