const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const KycSchema = new mongoose.Schema(
  {
    aadhaarUrl: String,
    panUrl: String,
    status: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
    notes: String,
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["farmer", "buyer", "serviceProvider", "admin", "warehousePartner", "financePartner"],
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    location: {
      village: String,
      district: String,
      state: { type: String, default: "Madhya Pradesh" },
      coordinates: { lat: Number, lng: Number },
    },
    language: { type: String, enum: ["en", "hi"], default: "en" },
    password: { type: String, required: true, minlength: 8, select: false },
    trustScore: { type: Number, default: 70, min: 0, max: 100 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    kyc: { type: KycSchema, default: () => ({}) },
    refreshTokens: [{ token: String, createdAt: { type: Date, default: Date.now } }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.matchPassword = function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", UserSchema);
