import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, CloudSun, HandCoins, LockKeyhole, Route as RouteIcon, ShoppingBasket, Truck, Warehouse } from "lucide-react";
import { Link } from "react-router-dom";
import { FeatureCard } from "../components/Common";
import { PriceTicker } from "../components/PriceTicker";
import { usePreferences } from "../context/PreferencesContext";
import { DEFAULT_CROP_IMAGE } from "../lib/api";

const MotionSpan = motion.span;
const MotionH1 = motion.h1;

export function Landing() {
  const { t, lowData } = usePreferences();

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <MotionSpan className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <BadgeCheck size={16} /> Verified rural trade network
          </MotionSpan>
          <MotionH1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            {t.hero}
          </MotionH1>
          <p>{t.subhero}</p>
          <div className="hero-actions">
            <Link className="primary" to="/marketplace">
              {t.cta}
              <ArrowRight size={18} />
            </Link>
            <Link className="secondary" to="/auth">
              {t.register}
            </Link>
          </div>
          <div className="hero-stats">
            {["Rs 8.4Cr trade secured", "31k farmers onboarded", "18 min avg negotiation"].map((stat) => (
              <div key={stat}>
                <strong>{stat.split(" ")[0]}</strong>
                <span>{stat.replace(stat.split(" ")[0], "")}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="hero-visual">
          {!lowData && (
            <img
              src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80"
              alt="Farmer using digital marketplace"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_CROP_IMAGE;
              }}
            />
          )}
          <div className="floating-card live">
            <CloudSun size={20} />
            <span>Indore mandi live</span>
            <b>+4.8%</b>
          </div>
          <div className="floating-card escrow">
            <LockKeyhole size={20} />
            <span>Escrow protected</span>
            <b>Rs 3.4L</b>
          </div>
        </div>
      </section>
      <PriceTicker />
      <section className="section-grid">
        <FeatureCard icon={ShoppingBasket} title="Direct marketplace" text="Crop listing, purchase requests, negotiation, delivery tracking, and buyer recommendations." />
        <FeatureCard icon={Truck} title="Middlemen transformed" text="Verified logistics, quality agents, collection centers, onboarding facilitators, ratings, and fee caps." />
        <FeatureCard icon={HandCoins} title="Escrow trust workflow" text="Buyer deposits are held until quality and delivery confirmations release payment to farmers." />
        <FeatureCard icon={Warehouse} title="Warehouse financing" text="Digital receipts, storage timelines, financing eligibility, and deferred selling estimators." />
      </section>
      <section className="panel-section">
        <div className="section-heading">
          <span className="eyebrow">
            <RouteIcon size={16} /> How platform works
          </span>
          <h2>From crop upload to verified payment release.</h2>
        </div>
        <div className="timeline-grid">
          {["Upload crop", "Compare mandi price", "Negotiate live", "Fund escrow", "Verify delivery", "Release payment"].map((step, index) => (
            <div className="timeline-step" key={step}>
              <span>{index + 1}</span>
              <b>{step}</b>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
