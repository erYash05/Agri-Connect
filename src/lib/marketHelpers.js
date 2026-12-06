import { useEffect, useState } from "react";
import { API_BASE, DEFAULT_CROP_IMAGE } from "./api";

export const FALLBACK_PRICES = [
  { commodity: "Soybean", mandi: "Indore", district: "Indore", min: 4420, max: 4860, modal: 4680, date: "2026-05-25" },
  { commodity: "Wheat", mandi: "Ujjain", district: "Ujjain", min: 2325, max: 2580, modal: 2460, date: "2026-05-25" },
  { commodity: "Gram", mandi: "Dewas", district: "Dewas", min: 5980, max: 6410, modal: 6210, date: "2026-05-25" },
  { commodity: "Maize", mandi: "Bhopal", district: "Bhopal", min: 2180, max: 2390, modal: 2265, date: "2026-05-25" },
  { commodity: "Mustard", mandi: "Mandsaur", district: "Mandsaur", min: 5520, max: 5890, modal: 5710, date: "2026-05-25" },
];

export function normalizePrice(item) {
  return {
    commodity: item.commodity,
    mandi: item.mandi,
    district: item.district,
    min: Number(item.minPrice ?? item.min ?? 0),
    max: Number(item.maxPrice ?? item.max ?? 0),
    modal: Number(item.modalPrice ?? item.modal ?? 0),
    date: item.arrivalDate ?? item.date,
  };
}

export function useLivePrices() {
  const [livePrices, setLivePrices] = useState(FALLBACK_PRICES);

  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/api/market-prices`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Price API unavailable"))))
      .then((records) => {
        if (mounted && Array.isArray(records) && records.length) {
          const normalized = records.map(normalizePrice).filter((item) => item.commodity && item.mandi);
          if (normalized.length) setLivePrices(normalized);
        }
      })
      .catch(() => {
        if (mounted) setLivePrices(FALLBACK_PRICES);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return livePrices;
}

export function normalizeCrop(item) {
  const id = item._id || item.id;
  const farmerObj =
    typeof item.farmer === "object" && item.farmer
      ? item.farmer
      : { name: item.farmer || "Verified farmer", trustScore: item.trust || 82 };
  const locationText =
    typeof item.location === "string"
      ? item.location
      : [item.location?.village, item.location?.district].filter(Boolean).join(", ") || "Madhya Pradesh";

  return {
    id,
    _id: id,
    commodity: item.commodity || item.crop,
    variety: item.variety || "",
    crop: `${item.commodity || item.crop}${item.variety ? ` ${item.variety}` : ""}`,
    farmer: farmerObj.name || "Verified farmer",
    farmerId: farmerObj._id || item.farmerId || "",
    location: locationText,
    district: item.location?.district || "",
    quantityQuintal: Number(item.quantityQuintal || item.quantity || 0),
    quantity: `${item.quantityQuintal || item.quantity || 0} quintal`,
    grade: item.grade || "A",
    moisturePercent: Number(item.moisturePercent ?? item.moisture ?? 0),
    moisture: `${item.moisturePercent ?? item.moisture ?? 0}%`,
    price: Number(item.expectedPrice || item.price || 0),
    availability: item.harvestWindow?.from
      ? `${new Date(item.harvestWindow.from).toLocaleDateString()} onward`
      : item.availability || "Ready now",
    trust: farmerObj.trustScore || item.trust || 82,
    media: item.media || [],
    image: item.media?.[0]?.url || item.image || DEFAULT_CROP_IMAGE,
    status: item.status || "active",
    offlineDemo: Boolean(item.offlineDemo),
  };
}
