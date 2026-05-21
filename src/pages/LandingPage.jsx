 /* "// AgriConnect - Landing Page*/
import React from "react";
import { useNavigate } from "react-router-dom";
import {
  FaChartLine, FaHandshake, FaCommentDots, FaCloudSun,
  FaShoppingCart, FaSeedling, FaArrowRight,
} from "react-icons/fa";
import Navbar from "../components/Navbar/Navbar.jsx";
import Hero from "../components/Hero/Hero.jsx";
import Footer from "../components/Footer/Footer.jsx";
import "../styles/LandingPage.css";

const features = [
  { id: 1, icon: <FaChartLine />, title: "Live Price Trends", desc: "Track real-time mandi prices and market shifts in your region.", color: "green" },
  { id: 2, icon: <FaHandshake />, title: "Direct Connections", desc: "Skip middlemen. Connect with verified buyers directly.", color: "orange" },
  { id: 3, icon: <FaCommentDots />, title: "Real-Time Chat", desc: "Negotiate, confirm, and coordinate orders instantly.", color: "blue" },
  { id: 4, icon: <FaCloudSun />, title: "Weather Insights", desc: "Hyper-local forecasts to plan harvest and irrigation.", color: "purple" },
  { id: 5, icon: <FaShoppingCart />, title: "Easy Ordering", desc: "Buyers place orders with one tap — fully transparent.", color: "pink" },
  { id: 6, icon: <FaSeedling />, title: "Crop Management", desc: "Manage listings, stock and pricing from one dashboard.", color: "teal" },
];

const stats = [
  { val: "10K+", label: "Active Farmers" },
  { val: "5K+", label: "Registered Buyers" },
  { val: "50K+", label: "Products Listed" },
  { val: "95%", label: "Satisfaction Rate" },
];

const farmerSteps = [
  { n: 1, title: "Create Profile", desc: "Sign up as a farmer in 2 minutes — no paperwork." },
  { n: 2, title: "Add Crop Listings", desc: "List your produce with photos, quantity and price." },
  { n: 3, title: "Connect With Buyers", desc: "Receive offers and manage deals in real-time." },
];

const buyerSteps = [
  { n: 1, title: "Browse Products", desc: "Discover fresh produce from farms near you." },
  { n: 2, title: "Contact Farmers", desc: "Chat directly to negotiate and confirm details." },
  { n: 3, title: "Place Orders", desc: "Pay securely and track delivery end-to-end." },
];

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="ac-landing" data-testid="landing-page">
      <Navbar variant="landing" />

      <Hero />

      {/* Features */}
      <section className="ac-section" id="features" data-testid="features-section">
        <div className="ac-container">
          <div className="ac-section-head">
            <span className="ac-eyebrow">Why AgriConnect</span>
            <h2>Key Features</h2>
            <p>Everything you need to run a modern, profitable farming business.</p>
          </div>

          <div className="ac-features-grid">
            {features.map((f) => (
              <div
                key={f.id}
                className={`ac-feature-card ac-feat-${f.color}`}
                data-testid={`feature-card-${f.id}`}
              >
                <div className={`ac-feature-icon ac-feat-icon-${f.color}`}>{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="ac-stats-section" data-testid="stats-section">
        <div className="ac-container">
          <div className="ac-stats-grid">
            {stats.map((s) => (
              <div key={s.label} className="ac-stat-item">
                <strong>{s.val}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="ac-section ac-section-light" id="about" data-testid="how-it-works">
        <div className="ac-container">
          <div className="ac-section-head">
            <span className="ac-eyebrow">Simple Process</span>
            <h2>How It Works</h2>
            <p>Get started in minutes — whether you grow it or buy it.</p>
          </div>

          <div className="ac-how-grid">
            <div className="ac-how-col">
              <h3 className="ac-how-title">For Farmers</h3>
              {farmerSteps.map((s) => (
                <div key={s.n} className="ac-how-step ac-step-gree">
                  <span className="ac-how-num">{s.n}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="ac-how-col">
              <h3 className="ac-how-title">For Buyers</h3>
              {buyerSteps.map((s) => (
                <div key={s.n} className="ac-how-step ac-step-orange">
                  <span className="ac-how-num">{s.n}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="ac-cta-section" data-testid="cta-section">
        <div className="ac-container">
          <h2>Ready to Transform Agriculture?</h2>
          <p>Join thousands of farmers and buyers already growing with AgriConnect.</p>
          <button
            className="ac-btn ac-btn-white ac-btn-lg\"
            data-testid="cta-start-btn"
            onClick={() => navigate("/signup")}
          >
            Start Your Journey <FaArrowRight />
          </button>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
 