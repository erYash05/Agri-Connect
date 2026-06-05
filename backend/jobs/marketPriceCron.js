const marketPriceService = require("../services/marketPriceService");

function startMarketPriceCron(io) {
  const sync = async () => {
    const records = await marketPriceService.syncLivePrices();
    if (io) io.emit("market:prices", records.slice(0, 25));
    return records;
  };

  sync().catch((error) => console.error("Initial mandi price sync failed:", error.message));

  try {
    const cron = require("node-cron");
    cron.schedule("*/30 * * * *", () => sync().catch((error) => console.error("Mandi price sync failed:", error.message)));
  } catch {
    setInterval(() => sync().catch((syncError) => console.error("Mandi price sync failed:", syncError.message)), 30 * 60 * 1000);
  }
}

module.exports = startMarketPriceCron;
