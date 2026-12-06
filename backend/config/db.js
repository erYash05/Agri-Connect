const mongoose = require("mongoose");
const env = require("./env");

async function connectDB() {
  mongoose.set("strictQuery", true);
  mongoose.set("bufferCommands", false);
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log("MongoDB connected:", mongoose.connection.host);
    return mongoose.connection;
  } catch (err) {
    console.warn("MongoDB not connected — running with offline/mock database fallback:", err.message);
    return null;
  }
}

module.exports = connectDB;
