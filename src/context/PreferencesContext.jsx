import { createContext, useContext, useEffect, useState } from "react";
import { translations } from "../i18n/translations";

const PREFS_KEY = "agriconnect_prefs";

const PreferencesContext = createContext(null);

function loadPrefs() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    return {
      lang: parsed.lang === "hi" ? "hi" : "en",
      dark: Boolean(parsed.dark),
      lowData: Boolean(parsed.lowData),
    };
  } catch {
    return { lang: "en", dark: false, lowData: false };
  }
}

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(loadPrefs);

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const toggleLang = () => setPrefs((p) => ({ ...p, lang: p.lang === "en" ? "hi" : "en" }));
  const toggleDark = () => setPrefs((p) => ({ ...p, dark: !p.dark }));
  const toggleLowData = () => setPrefs((p) => ({ ...p, lowData: !p.lowData }));

  const t = translations[prefs.lang] || translations.en;

  return (
    <PreferencesContext.Provider value={{ ...prefs, t, toggleLang, toggleDark, toggleLowData }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
}
