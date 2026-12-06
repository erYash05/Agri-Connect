import { useCallback, useEffect, useState } from "react";
import { Filter, LocateFixed, RotateCcw, Search } from "lucide-react";
import { CropCard } from "../components/CropCard";
import { normalizeCrop } from "../lib/marketHelpers";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import { apiRequest, getLocalCrops } from "../lib/api";

export function Marketplace() {
  const { session } = useAuth();
  const { t } = usePreferences();

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    commodity: "",
    district: "",
    grade: "",
    maxMoisture: "",
    readyNow: false,
    escrowReady: false,
  });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [marketCrops, setMarketCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCrops = useCallback(async () => {
    setLoading(true);
    setError("");
    const active = { ...appliedFilters, search };

    const applyClientFilters = (list) =>
      list.filter((crop) => {
        if (active.search) {
          const q = active.search.toLowerCase();
          const match = [crop.crop, crop.location, crop.farmer, crop.district].some((v) =>
            String(v || "").toLowerCase().includes(q)
          );
          if (!match) return false;
        }
        if (active.commodity && !crop.commodity.toLowerCase().includes(active.commodity.toLowerCase())) return false;
        if (active.district && !crop.location.toLowerCase().includes(active.district.toLowerCase())) return false;
        if (active.grade && crop.grade.toLowerCase() !== active.grade.toLowerCase()) return false;
        if (active.maxMoisture !== "" && crop.moisturePercent > Number(active.maxMoisture)) return false;
        if (active.readyNow && !String(crop.availability).toLowerCase().includes("ready")) return false;
        if (active.escrowReady && crop.trust < 70) return false;
        return true;
      });

    if (session?.offlineDemo) {
      setMarketCrops(applyClientFilters(getLocalCrops().map(normalizeCrop)));
      setLoading(false);
      return;
    }

    try {
      const params = new URLSearchParams();
      if (active.search) params.set("search", active.search);
      if (active.commodity) params.set("commodity", active.commodity);
      if (active.district) params.set("district", active.district);
      if (active.grade) params.set("grade", active.grade);
      if (active.maxMoisture !== "") params.set("maxMoisture", active.maxMoisture);

      const records = await apiRequest(`/api/marketplace/crops${params.toString() ? `?${params.toString()}` : ""}`);
      const normalized = Array.isArray(records) ? records.map(normalizeCrop) : [];
      setMarketCrops(applyClientFilters(normalized));
    } catch (err) {
      setError(err.message || "Could not load live marketplace listings.");
      setMarketCrops(applyClientFilters(getLocalCrops().map(normalizeCrop)));
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, search, session?.offlineDemo]);

  useEffect(() => {
    const timer = setTimeout(loadCrops, 200);
    return () => clearTimeout(timer);
  }, [loadCrops]);

  const handleApply = (e) => {
    e.preventDefault();
    setAppliedFilters(filters);
  };

  const handleReset = () => {
    const empty = { commodity: "", district: "", grade: "", maxMoisture: "", readyNow: false, escrowReady: false };
    setSearch("");
    setFilters(empty);
    setAppliedFilters(empty);
  };

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <LocateFixed size={16} /> Madhya Pradesh live market
          </span>
          <h1>{t.marketplace}</h1>
        </div>
        <div className="searchbar">
          <Search size={18} />
          <input
            aria-label={t.searchPlaceholder}
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Filter size={18} />
        </div>
      </div>

      {error && <div className="form-error" style={{ marginBottom: 16 }}>{error} (Showing demo listings)</div>}

      <div className="market-layout">
        <form className="filter-panel" onSubmit={handleApply}>
          <h3>{t.filters}</h3>
          <label>
            {t.commodity}
            <input
              className="filter-input"
              placeholder="e.g. Soybean, Wheat"
              value={filters.commodity}
              onChange={(e) => setFilters((f) => ({ ...f, commodity: e.target.value }))}
            />
          </label>
          <label>
            {t.district}
            <input
              className="filter-input"
              placeholder="e.g. Indore, Sehore"
              value={filters.district}
              onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value }))}
            />
          </label>
          <label>
            {t.grade}
            <select
              className="select-input"
              value={filters.grade}
              onChange={(e) => setFilters((f) => ({ ...f, grade: e.target.value }))}
            >
              <option value="">All grades</option>
              <option value="Premium">Premium</option>
              <option value="A">A</option>
              <option value="B">B</option>
            </select>
          </label>
          <label>
            {t.maxMoisture}
            <input
              className="filter-input"
              type="number"
              min="0"
              max="30"
              step="0.5"
              placeholder="e.g. 12"
              value={filters.maxMoisture}
              onChange={(e) => setFilters((f) => ({ ...f, maxMoisture: e.target.value }))}
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={filters.readyNow}
              onChange={(e) => setFilters((f) => ({ ...f, readyNow: e.target.checked }))}
            />
            Ready now
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={filters.escrowReady}
              onChange={(e) => setFilters((f) => ({ ...f, escrowReady: e.target.checked }))}
            />
            Escrow verified (Trust 70+)
          </label>
          <button type="submit" className="primary full">
            {t.applyFilters}
          </button>
          <button type="button" className="secondary full" onClick={handleReset}>
            <RotateCcw size={15} /> {t.resetFilters}
          </button>
        </form>

        <section className="crop-grid">
          {loading ? (
            <div className="empty-state">Loading crops...</div>
          ) : marketCrops.length === 0 ? (
            <div className="empty-state">No crops matched your current filters.</div>
          ) : (
            marketCrops.map((crop) => <CropCard crop={crop} key={crop.id} />)
          )}
        </section>
      </div>
    </main>
  );
}
