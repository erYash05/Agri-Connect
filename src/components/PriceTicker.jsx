import { Sparkles } from "lucide-react";
import { usePreferences } from "../context/PreferencesContext";
import { useLivePrices } from "../lib/marketHelpers";

export function PriceTicker() {
  const { t } = usePreferences();
  const livePrices = useLivePrices();

  return (
    <section className="ticker" aria-label={t.today}>
      <div className="ticker-title">
        <Sparkles size={18} /> {t.today}
      </div>
      <div className="ticker-viewport">
        <div className="ticker-track">
          {livePrices.concat(livePrices).map((item, index) => (
            <span className="ticker-pill" key={`${item.commodity}-${item.mandi}-${index}`}>
              {item.commodity} <b>Rs {item.modal}</b> {item.mandi}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
