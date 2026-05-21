
 /*"// AgriConnect - Footer (used on every page) */


import React from "react";
import { Link } from "react-router-dom";
import { FaLeaf, FaEnvelope, FaPhone, FaMapMarkerAlt, FaTwitter, FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import "./Footer.css";

const Footer = () => {
  return (
    <footer className="ac-footer" data-testid="footer">
      <div className="ac-container ac-footer-grid">
        <div className="ac-footer-col ac-footer-brand">
          <Link to="/" className="ac-footer-logo">
            <span className="ac-footer-logo-icon"><FaLeaf /></span>
            <span>AgriConnect</span>
          </Link>
          <p className="ac-footer-desc">
            Bridging farmers and buyers with trusted, real-time agricultural
            commerce. Built by farmers, for farmers.
          </p>
          <div className="ac-footer-socials">
            <a href="#" className="ac-socia"><FaTwitter /></a>
            <a href="#" className="ac-social"><FaFacebookF /></a>
            <a href="#" className="ac-social"><FaInstagram /></a>
            <a href="#" className="ac-social"><FaLinkedinIn /></a>
          </div>
        </div>

        <div className="ac-footer-col">
          <h4>Platform</h4>
          <a href="/marketplace">Marketplace</a>
          <a href="#features">Features</a>
          <a href="/dashboard">Dashboard</a>
          <a href="#pricing">Pricing</a>
        </div>

        <div className="ac-footer-col">
          <h4>Resources</h4>
          <a href="#blog">Blog</a>
          <a href="#help">Help Center</a>
          <a href="#guides">Farming Guides</a>
          <a href="#api">Developer API</a>
        </div>

        <div className="ac-footer-col">
          <h4>Contact</h4>
          <p className="ac-footer-line"><FaEnvelope /> hello@agriconnect.com</p>
          <p className="ac-footer-line"><FaPhone /> +1 (555) 123-4567</p>
          <p className="ac-footer-line"><FaMapMarkerAlt /> 1234 Harvest Lane, CA</p>
        </div>
      </div>

      <div className="ac-footer-bottom">
        <p>© {new Date().getFullYear()} AgriConnect. All rights reserved.</p>
        <div className="ac-footer-legal">
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Cookies</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
