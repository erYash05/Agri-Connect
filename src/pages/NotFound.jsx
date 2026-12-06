import { AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../context/PreferencesContext";

export function NotFound() {
  const { t } = usePreferences();

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">
          <AlertTriangle size={16} /> 404
        </span>
        <h1>{t.notFoundTitle}</h1>
        <p className="auth-muted">{t.notFoundDesc}</p>
        <Link className="primary" to="/">
          {t.backHome}
        </Link>
      </section>
    </main>
  );
}
