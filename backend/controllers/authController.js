const User = require("../models/User");
const jwt = require("jsonwebtoken");

// High performance secure execution helper to package token structures
const generateToken = (res, userId) => {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "30d"
  });

  // Persists token in an HTTP-Only secure cookie profile layer to eliminate XSS vulnerability vectors
  res.cookie("jwt", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", 
    sameSite: "strict",
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 Days in milliseconds
  });
  
  return token;
};

// @desc    Register new account profile
// @route   POST /api/auth/signup
exports.signUpUser = async (req, res) => {
  try {
    const { role, name, email, phone, location, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "An account with that email already exists." });
    }

    const user = await User.create({ role, name, email, phone, location, password });
    
    const token = generateToken(res, user._id);

    res.status(201).json({
      _id: user._id,
      role: user.role,
      name: user.name,
      email: user.email,
      token // Provided inline in case your frontend environment relies on local storage capture fallbacks
    });
  } catch (error) {
    res.status(500).json({ message: "Server error encountered during account processing.", error: error.message });
  }
};

// @desc    Authenticate existing dashboard profiles
// @route   POST /api/auth/signin
exports.signInUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email credentials or incorrect password assignment." });
    }

    const token = generateToken(res, user._id);

    res.status(200).json({
      _id: user._id,
      role: user.role,
      name: user.name,
      email: user.email,
      token
    });
  } catch (error) {
    res.status(500).json({ message: "Server processing error handled inside login verification thread.", error: error.message });
  }
};

// @desc    Clear active web session profile values
// @route   POST /api/auth/signout
exports.signOutUser = (req, res) => {
  res.cookie("jwt", "", {
    httpOnly: true,
    expires: new Date(0)
  });
  res.status(200).json({ message: "Session dropped safely. Disconnected." });
};
