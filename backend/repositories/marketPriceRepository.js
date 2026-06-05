const MarketPrice = require("../models/MarketPrice");

async function upsertMany(records) {
  if (!records.length) return [];
  const operations = records.map((record) => ({
    updateOne: {
      filter: { commodity: record.commodity, mandi: record.mandi, arrivalDate: record.arrivalDate },
      update: { $set: record },
      upsert: true,
    },
  }));
  await MarketPrice.bulkWrite(operations, { ordered: false });
  return MarketPrice.find({}).sort({ updatedAt: -1 }).limit(100);
}

function latest(filter = {}) {
  return MarketPrice.find(filter).sort({ arrivalDate: -1, updatedAt: -1 }).limit(100);
}

module.exports = { upsertMany, latest };
