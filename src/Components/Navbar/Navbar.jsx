 /* "// AgriConnect - Reusable Top Navigation Bar */


import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaLeaf, FaBars, FaTimes } from "react-icons/fa";
import "./Navbar.css";

const Navbar = ({ variant = "landing" }) => {
  // Variant lets us tweak menu items per page (landing vs marketplace)
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const links =
    variant === "marketplace"
      ? [
          { label: "Marketplace", to: "/marketplace" },
          { label: "Categories", to: "/marketplace" },
        ]
      : [
          { label: "Marketplace", to: "/marketplace" },
          { label: "Features", to: "/#features" },
          { label: "About", to: "/#about" },
        ];

  return (
    <header className="ac-navbar" data-testid="navbar">
      <div className="ac-container ac-navbar-inner">
        {/* Logo */}
        <Link to="/" className="ac-logo" data-testid="navbar-logo">
          <span className="ac-logo-icon">
            <FaLeaf />
          </span>
          <span className="ac-logo-text">AgriConnect</span>
        </Link>

        {/* Desktop links */}
        <nav className="ac-nav-links">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.to}
              className="ac-nav-link"
              data-testid={`nav-link-${l.label.toLowerCase()}`}
              onClick={(e) => {
                if (l.to.startsWith("/#")) return;
                e.preventDefault();
                navigate(l.to);
              }}
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* Auth buttons */}
        <div className="ac-nav-actions">
          <button
            className="ac-btn ac-btn-ghost"
            data-testid="navbar-login-btn"
            onClick={() => navigate("/signin")}
          >
            Login
          </button>
          <button
            className="ac-btn ac-btn-primary"
            data-testid="navbar-signup-btn"
            onClick={() => navigate("/signup")}
          >
            Sign Up
          </button>
        </div>

        {/* Mobile toggle */}
        <button
          className="ac-mobile-toggle"
          onClick={() => setMobileOpen(!mobileOpen)}
          data-testid="navbar-mobile-toggle"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="ac-mobile-menu" data-testid="navbar-mobile-menu">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.to}
              className="ac-mobile-link"
              onClick={(e) => {
                e.preventDefault();
                setMobileOpen(false);
                if (!l.to.startsWith("/#")) navigate(l.to);
              }}
            >
              {l.label}
            </a>
          ))}
          <button
            className="ac-btn ac-btn-ghost ac-mobile-btn"
            onClick={() => {
              setMobileOpen(false);
              navigate("/signin");
            }}
          >
            Login
          </button>
          <button
            className="ac-btn ac-btn-primary ac-mobile-btn"
            onClick={() => {
              setMobileOpen(false);
              navigate("/signup");
            }}
          >
            Sign Up
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
