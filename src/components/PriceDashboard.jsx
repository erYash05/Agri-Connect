import { useMemo, useState } from "react";
import { Gauge } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLivePrices } from "../lib/marketHelpers";
import { usePreferences } from "../context/PreferencesContext";

export function PriceDashboard({ initialCommodity = "Soybean" }) {
  const { t } = usePreferences();
  const livePrices = useLivePrices();

  const commodities = useMemo(
    () => Array.from(new Set(livePrices.map((item) => item.commodity).filter(Boolean))),
    [livePrices]
  );

  const [selectedCommodity, setSelectedCommodity] = useState(initialCommodity);
  const activeCommodity = commodities.includes(selectedCommodity) ? selectedCommodity : commodities[0] || "Soybean";

  const commodityRows = useMemo(
    () => livePrices.filter((item) => item.commodity?.toLowerCase() === activeCommodity.toLowerCase()),
    [livePrices, activeCommodity]
  );

  const bestForCommodity = useMemo(() => {
    const pool = commodityRows.length ? commodityRows : livePrices;
    return pool.reduce((winner, item) => (item.modal > winner.modal ? item : winner), pool[0]);
  }, [commodityRows, livePrices]);

  return (
    <section className="chart-panel">
      <div className="section-heading inline">
        <div>
          <span className="eyebrow">
            <Gauge size={16} /> {t.today}
          </span>
          <h2>Commodity comparison</h2>
        </div>
        <div className="chart-controls">
          <select
            className="select-input"
            aria-label="Filter best mandi commodity"
            value={activeCommodity}
            onChange={(e) => setSelectedCommodity(e.target.value)}
          >
            {commodities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {bestForCommodity && (
            <span className="recommendation">
              Best {activeCommodity} mandi: {bestForCommodity.mandi} (Rs {bestForCommodity.modal}/q)
            </span>
          )}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={livePrices}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="commodity" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="min" name="Min" fill="#83b735" radius={[6, 6, 0, 0]} />
          <Bar dataKey="modal" name="Modal" fill="#f4a62a" radius={[6, 6, 0, 0]} />
          <Bar dataKey="max" name="Max" fill="#db6b2b" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}
