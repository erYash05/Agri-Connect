const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const env = require("./config/env");
const authRoutes = require("./routes/authRoutes");
const marketplaceRoutes = require("./routes/marketplaceRoutes");
const marketPriceRoutes = require("./routes/marketPriceRoutes");
const warehouseRoutes = require("./routes/warehouseRoutes");
const adminRoutes = require("./routes/adminRoutes");
const profileRoutes = require("./routes/profileRoutes");
const orderRoutes = require("./routes/orderRoutes");
const engagementRoutes = require("./routes/engagementRoutes");
const disputeRoutes = require("./routes/disputeRoutes");
const serviceProviderRoutes = require("./routes/serviceProviderRoutes");
const smartRoutes = require("./routes/smartRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const registerSockets = require("./sockets");
const startMarketPriceCron = require("./jobs/marketPriceCron");
const { helmetMiddleware, rateLimitMiddleware, xssMiddleware, mongoSanitizeMiddleware } = require("./middleware/security");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: env.frontendUrl, credentials: true },
});
app.set("io", io);

app.use(helmetMiddleware);
app.use(rateLimitMiddleware);
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(mongoSanitizeMiddleware);
app.use(xssMiddleware);

app.get("/health", (req, res) => res.json({ status: "ok", service: "AgriConnect API" }));
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/market-prices", marketPriceRoutes);
app.use("/api/warehouse", warehouseRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/engagement", engagementRoutes);
app.use("/api/disputes", disputeRoutes);
app.use("/api/service-providers", serviceProviderRoutes);
app.use("/api/smart", smartRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found" });
});

const distPath = path.resolve(__dirname, "../dist");
app.use(express.static(distPath));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api") || req.path.startsWith("/socket.io")) return next();
  return res.sendFile(path.join(distPath, "index.html"));
});

app.use((err, req, res, next) => {
  if (
    err.name === "MongooseError" ||
    err.name === "MongoNetworkError" ||
    err.name === "MongoServerSelectionError" ||
    err.message?.includes("buffering timed out") ||
    err.message?.includes("Client must be connected")
  ) {
    console.warn("[AI Studio] Database offline — returning mock empty response");
    if (req.method === "GET") {
      return res.json(req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {});
    }
    return res.status(503).json({
      error: "Service temporarily unavailable (database offline)",
      message: "Service temporarily unavailable (database offline)",
    });
  }
  return next(err);
});

app.use((err, req, res, _next) => {
  const statusCode = err.statusCode || res.statusCode || 500;
  res.status(statusCode === 200 ? 500 : statusCode).json({
    message: err.message || "Server error",
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
  });
});

async function start() {
  await connectDB();
  registerSockets(io);
  startMarketPriceCron(io);
  server.listen(env.port, "0.0.0.0", () => console.log(`AgriConnect API listening on 0.0.0.0:${env.port}`));
}

start().catch((error) => {
  console.error("Startup failed:", error);
  process.exit(1);
});
