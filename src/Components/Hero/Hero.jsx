
 /* AgriConnect - Hero Section (used on Landing Page) */  


import React from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaSearch, FaLeaf } from "react-icons/fa";
import "./Hero.css";

const Hero = () => {
  const navigate = useNavigate();
  return (
    <section className="ac-hero" data-testid="hero-section">
      <div className="ac-container ac-hero-grid">
        {/* Left side */}
        <div className="ac-hero-left fade-up">
          <span className="ac-hero-badge" data-testid="hero-badge">
            <FaLeaf /> Trusted by 15,000+ farmers
          </span>
          <h1 className="ac-hero-title">
            Farm-to-Market <br />
            <span className="ac-hero-title-accent">Digital Bridge</span>
          </h1>
          <p className="ac-hero-desc">
            Connect directly with buyers, get real-time market prices,
            and grow your agribusiness with smart insights — all in one place.
          </p>

          <div className="ac-hero-actions">
            <button
              className="ac-btn ac-btn-primary ac-btn-lg"
              data-testid="hero-get-started-btn"
              onClick={() => navigate("/signup")}
            >
              Get Started <FaArrowRight />
            </button>
            <button
              className="ac-btn ac-btn-outline ac-btn-lg"
              data-testid="hero-explore-btn"
              onClick={() => navigate("/marketplace")}
            >
              <FaSearch /> Explore Market
            </button>
          </div>

          <div className="ac-hero-mini-stats">
            <div className="ac-mini-stat">
              <strong>10K+</strong>
              <span>Farmers</span>
            </div>
            <div className="ac-divider" />
            <div className="ac-mini-stat">
              <strong>5K+</strong>
              <span>Buyers</span>
            </div>
            <div className="ac-divider" />
            <div className="ac-mini-stat">
              <strong>50K+</strong>
              <span>Products</span>
            </div>
          </div>
        </div>

        {/* Right side - Image card */}
        <div className="ac-hero-right fade-up">
          <div className="ac-hero-image-wrap">
            <img
              src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80"
              alt="Farmer in field"
              className="ac-hero-image"
            />
            <div className="ac-floating-card ac-floating-card-1">
              <div className="ac-fc-icon-green">
                <FaLeaf />
              </div>
              <div>
                <strong>Live Prices</strong>
                <span>Real-time market data</span>
              </div>
            </div>
            <div className="ac-floating-card ac-floating-card-2">
              <div className="ac-fc-stat">+24%</div>
              <span>Avg. earnings boost</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
 