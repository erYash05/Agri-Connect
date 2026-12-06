const CropListing = require("../models/CropListing");
const User = require("../models/User");
const marketPriceService = require("./marketPriceService");

async function farmerRecommendations(userId, commodity = "Soybean") {
  const bestMandi = await marketPriceService.recommendBestMandi(commodity);
  const trustedBuyers = await User.find({ role: "buyer", isActive: true }).sort({ trustScore: -1 }).limit(5).select("name location trustScore rating");
  return {
    bestMandi,
    trustedBuyers,
    advice: `${bestMandi?.mandi || "Nearest mandi"} has the strongest modal price signal for ${commodity}.`,
    userId,
  };
}

async function fraudScanListing(listingId) {
  const listing = await CropListing.findById(listingId);
  if (!listing) {
    const err = new Error("Crop listing not found");
    err.statusCode = 404;
    throw err;
  }
  const flags = [];
  if (listing.moisturePercent > 14) flags.push({ code: "HIGH_MOISTURE", note: "Moisture exceeds safe trading band.", severity: "medium" });
  if (listing.expectedPrice > 10000) flags.push({ code: "PRICE_OUTLIER", note: "Expected price is unusually high.", severity: "high" });
  listing.fraudFlags = flags;
  await listing.save();
  return { listingId, flags, trustImpact: flags.length ? -8 : 4 };
}

function pricePrediction(commodity = "Soybean") {
  const base = commodity.toLowerCase().includes("wheat") ? 2450 : 4680;
  return Array.from({ length: 7 }, (_, index) => ({
    day: index + 1,
    predictedModalPrice: Math.round(base + index * 28 + Math.sin(index) * 34),
  }));
}

function optimizeRoute({ from, to, stops = [] }) {
  return {
    from,
    to,
    stops,
    optimizedPath: [from, ...stops.sort(), to].filter(Boolean),
    estimatedDistanceKm: 42 + stops.length * 11,
    estimatedSavingsPercent: 12,
  };
}

module.exports = { farmerRecommendations, fraudScanListing, pricePrediction, optimizeRoute };
