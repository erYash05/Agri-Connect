const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

module.exports = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/agriconnect",
  jwtSecret: process.env.JWT_SECRET || "change_this_secret",
  refreshSecret: process.env.REFRESH_TOKEN_SECRET || "change_this_refresh_secret",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  dataGovMandiUrl:
    process.env.DATA_GOV_MANDI_URL ||
    "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b&format=json&filters[state.keyword]=Madhya%20Pradesh",
};
