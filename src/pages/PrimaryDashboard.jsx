import { Gauge, Leaf, LockKeyhole, MessageCircle, ShieldCheck, ShoppingBasket, Sprout } from "lucide-react";
import { Link } from "react-router-dom";
import { FeatureCard } from "../components/Common";
import { PriceTicker } from "../components/PriceTicker";
import { usePreferences } from "../context/PreferencesContext";

export function PrimaryDashboard() {
  const { t } = usePreferences();

  return (
    <main className="page">
      <section className="primary-dashboard">
        <div>
          <span className="eyebrow">
            <Leaf size={16} /> AgriConnect
          </span>
          <h1>{t.hero}</h1>
          <p>{t.subhero}</p>
          <div className="hero-actions">
            <Link className="primary" to="/register/farmer">
              <Sprout size={18} /> {t.farmer} {t.register}
            </Link>
            <Link className="secondary" to="/register/buyer">
              <ShoppingBasket size={18} /> {t.buyer} {t.register}
            </Link>
            <Link className="secondary" to="/signin">
              {t.login}
            </Link>
          </div>
        </div>
        <div className="primary-dashboard-panel">
          <h2>Platform overview</h2>
          <div className="activity-row">
            <Gauge size={20} />
            <div>
              <b>Live mandi prices</b>
              <span>Visible to all</span>
            </div>
          </div>
          <div className="activity-row">
            <ShieldCheck size={20} />
            <div>
              <b>Verified marketplace</b>
              <span>Register to trade</span>
            </div>
          </div>
          <div className="activity-row">
            <LockKeyhole size={20} />
            <div>
              <b>Escrow workflow</b>
              <span>Available after login</span>
            </div>
          </div>
        </div>
      </section>
      <PriceTicker />
      <section className="section-grid compact">
        <FeatureCard icon={Sprout} title="Farmer dashboard" text="Crop upload, buyer requests, price recommendations, escrow status, and WRS finance." />
        <FeatureCard icon={ShoppingBasket} title="Buyer dashboard" text="Crop discovery, connection requests, live bids, escrow funding, and delivery tracking." />
        <FeatureCard icon={MessageCircle} title="Socket.io live trade" text="Notifications, negotiation rooms, chat, typing, and bid updates after login." />
      </section>
    </main>
  );
}
