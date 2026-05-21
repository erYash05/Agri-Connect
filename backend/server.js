const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
require("dotenv").config();

const app = express();

// Middleware Framework Configuration
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true // Crucial flag layout allowing cookie headers to travel safely across cross-origin contexts
}));

// Route Definitions Injection
app.use("/api/auth", authRoutes);

// Catch-All Error Boundary Interceptor Layer
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
});

// Database Bindings and Startup Orchestration
const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:20000/agriconnect")
  .then(() => {
    app.listen(PORT, () => console.log(`AgriConnect Secure Core operating cleanly across Port: ${PORT}`));
  })
  .catch((err) => console.error("Database initialization fault caught:", err));
