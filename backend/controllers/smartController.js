const asyncHandler = require("../utils/asyncHandler");
const smartService = require("../services/smartService");

exports.farmerRecommendations = asyncHandler(async (req, res) => {
  res.json(await smartService.farmerRecommendations(req.user._id, req.query.commodity));
});

exports.fraudScan = asyncHandler(async (req, res) => {
  res.json(await smartService.fraudScanListing(req.params.listingId));
});

exports.pricePrediction = asyncHandler(async (req, res) => {
  res.json(await smartService.pricePrediction(req.query.commodity));
});

exports.optimizeRoute = asyncHandler(async (req, res) => {
  res.json(smartService.optimizeRoute(req.body));
});
