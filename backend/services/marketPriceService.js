const axios = require("axios");
const env = require("../config/env");
const marketPriceRepository = require("../repositories/marketPriceRepository");

const fallbackPrices = [
  { commodity: "Soybean", mandi: "Indore", district: "Indore", minPrice: 4420, maxPrice: 4860, modalPrice: 4680, arrivalDate: "2026-05-25" },
  { commodity: "Wheat", mandi: "Ujjain", district: "Ujjain", minPrice: 2325, maxPrice: 2580, modalPrice: 2460, arrivalDate: "2026-05-25" },
  { commodity: "Gram", mandi: "Dewas", district: "Dewas", minPrice: 5980, maxPrice: 6410, modalPrice: 6210, arrivalDate: "2026-05-25" },
  { commodity: "Maize", mandi: "Bhopal", district: "Bhopal", minPrice: 2180, maxPrice: 2390, modalPrice: 2265, arrivalDate: "2026-05-25" },
];

function normalizeRecord(record) {
  return {
    commodity: record.commodity || record.Commodity,
    mandi: record.market || record.mandi || record.Market,
    district: record.district || record.District,
    state: record.state || record.State || "Madhya Pradesh",
    minPrice: Number(record.min_price || record.minPrice || 0),
    maxPrice: Number(record.max_price || record.maxPrice || 0),
    modalPrice: Number(record.modal_price || record.modalPrice || 0),
    arrivalDate: record.arrival_date || record.arrivalDate || new Date().toISOString().slice(0, 10),
    raw: record,
  };
}

async function syncLivePrices() {
  let records = fallbackPrices;
  if (env.dataGovMandiUrl) {
    try {
      const { data } = await axios.get(env.dataGovMandiUrl, { timeout: 15000 });
      const parsed = (data.records || []).map(normalizeRecord).filter((record) => record.commodity && record.mandi);
      if (parsed.length) records = parsed;
    } catch {
      records = fallbackPrices;
    }
  }
  try {
    return await marketPriceRepository.upsertMany(records);
  } catch {
    return records;
  }
}

async function getLatestPrices(query = {}) {
  const filter = {};
  if (query.commodity) filter.commodity = new RegExp(query.commodity, "i");
  if (query.district) filter.district = new RegExp(query.district, "i");
  try {
    const latest = await marketPriceRepository.latest(filter);
    return latest.length ? latest : fallbackPrices;
  } catch {
    return fallbackPrices.filter((item) => {
      if (query.commodity && !new RegExp(query.commodity, "i").test(item.commodity)) return false;
      if (query.district && !new RegExp(query.district, "i").test(item.district)) return false;
      return true;
    });
  }
}

async function recommendBestMandi(commodity = "Soybean") {
  const prices = await getLatestPrices({ commodity });
  return prices.reduce((best, item) => (Number(item.modalPrice) > Number(best.modalPrice) ? item : best), prices[0]);
}

module.exports = { syncLivePrices, getLatestPrices, recommendBestMandi };
