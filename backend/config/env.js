const fs = require("fs");
const path = require("path");

function loadEnvFile(filePath, { overrideLocalMongo = false } = {}) {
  try {
    if (!fs.existsSync(filePath)) return;
    const content = fs.readFileSync(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIndex = line.indexOf("=");
      if (eqIndex <= 0) continue;
      const key = line.slice(0, eqIndex).trim();
      let value = line.slice(eqIndex + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      const existing = process.env[key];
      const isLocalDefaultMongo =
        overrideLocalMongo &&
        (key === "MONGO_URI" || key === "MONGODB_URI") &&
        typeof existing === "string" &&
        existing.startsWith("mongodb://localhost:") &&
        value.startsWith("mongodb+srv://");
      if (existing === undefined || existing === "" || isLocalDefaultMongo) {
        process.env[key] = value;
      }
    }
  } catch {
    // Ignore unreadable .env files
  }
}

loadEnvFile(path.resolve(__dirname, "../../.env"), { overrideLocalMongo: true });
loadEnvFile(path.resolve(__dirname, "../.env"), { overrideLocalMongo: true });

const isProd = process.env.NODE_ENV === "production";
const jwtSecret = process.env.JWT_SECRET || (isProd ? "" : "dev_jwt_secret_change_me");
const refreshSecret = process.env.REFRESH_TOKEN_SECRET || (isProd ? "" : "dev_refresh_secret_change_me");

if (isProd && (!jwtSecret || !refreshSecret || jwtSecret.includes("change_this") || refreshSecret.includes("change_this"))) {
  throw new Error("Production startup blocked: JWT_SECRET and REFRESH_TOKEN_SECRET must be set to strong random values.");
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/agriconnect",
  jwtSecret,
  refreshSecret,
  frontendUrl: process.env.FRONTEND_URL || true,
  dataGovMandiUrl: process.env.DATA_GOV_MANDI_URL || "",
};
