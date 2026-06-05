const asyncHandler = require("../utils/asyncHandler");
const marketPriceService = require("../services/marketPriceService");

exports.latest = asyncHandler(async (req, res) => {
  res.json(await marketPriceService.getLatestPrices(req.query));
});

exports.sync = asyncHandler(async (req, res) => {
  res.json({ synced: true, records: await marketPriceService.syncLivePrices() });
});

exports.recommendation = asyncHandler(async (req, res) => {
  const commodity = req.query.commodity || "Soybean";
  res.json({
    commodity,
    bestMandi: await marketPriceService.recommendBestMandi(commodity),
    reason: "Highest modal price in the latest cached mandi data.",
  });
});
