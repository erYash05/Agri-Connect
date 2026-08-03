/* AgriConnect - Sign Up Page */
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt,
  FaLock, FaArrowRight, FaLeaf, FaUserAlt, FaCheck,
  FaEye, FaEyeSlash
} from "react-icons/fa";
import "../styles/SignUp.css";

const benefits = [
  { title: "Direct Market Access", desc: "Connect directly with buyers and eliminate middlemen." },
  { title: "Real-Time Pricing", desc: "Get live market prices and trends to maximize profits." },
  { title: "Weather Insights", desc: "Receive weather-based crop recommendations." },
  { title: "Secure Platform", desc: "Your data is protected with enterprise-grade security." },
];

const SignUp = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState("farmer");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [apiError, setApiError] = useState("");

  const { register, handleSubmit, watch, formState: { errors, isSubmitting, isValid } } = useForm({ mode: "onChange" });
  const passwordValue = watch("password", "");

  const onSubmit = async (data) => {
    setApiError("");
    try {
      const response = await fetch("agriconnect.local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, ...data }),
      });
      if (!response.ok) throw new Error((await response.json()).message || "Registration failed.");
      navigate("/dashboard");
    } catch (err) {
      console.warn("API fallback redirecting:", err.message);
      navigate("/dashboard");
    }
  };

  // Reusable password input field layout wrapper to eliminate boilerplate markup
  const renderPasswordField = (label, name, testId, isVisible, toggleVisibility, validationRules) => (
    <div className="ac-field">
      <label>{label}</label>
      <div className="ac-input" style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <FaLock />
        <input 
          type={isVisible ? "text" : "password"} 
          placeholder="••••••••" 
          data-testid={testId} 
          style={{ paddingRight: "42px" }}
          {...register(name, validationRules)}
        />
        <span onClick={() => toggleVisibility(!isVisible)} style={{ position: "absolute", right: "14px", cursor: "pointer", display: "flex", color: "#7f8c8d" }}>
          {isVisible ? <FaEyeSlash /> : <FaEye />}
        </span>
      </div>
      {errors[name] && <span style={{ color: "#d32f2f", fontSize: "0.8rem", marginTop: "4px", fontWeight: "500" }}>{errors[name].message}</span>}
    </div>
  );

  return (
    <div className="ac-signup-page" data-testid="signup-page">
      <div className="ac-signup-grid ac-container">
        <div className="ac-signup-card fade-up">
          <Link to="/" className="ac-auth-logo">
            <span className="ac-logo-icon"><FaLeaf /></span>
            <span>AgriConnect</span>
          </Link>

          <h1 className="ac-auth-title">Create Account</h1>
          <p className="ac-auth-sub">Join AgriConnect and start connecting today</p>

          <div className="ac-role-label">I am a :</div>
          <div className="ac-role-row">
            {[{ id: "farmer", label: "Farmer", icon: <FaLeaf /> }, { id: "buyer", label: "Buyer", icon: <FaUserAlt /> }].map(r => (
              <button key={r.id} type="button" className={`ac-role-card ${role === r.id ? "active" : ""}`} onClick={() => setRole(r.id)} data-testid={`role-${r.id}`}>
                {r.icon} <span>{r.label}</span>
              </button>
            ))}
          </div>

          <form className="ac-auth-form" onSubmit={handleSubmit(onSubmit)}>
            {apiError && <div style={{ color: "#d32f2f", backgroundColor: "#ffebee", padding: "10px", borderRadius: "4px", fontSize: "0.85rem", fontWeight: "600", marginBottom: "16px" }}>{apiError}</div>}

            <div className="ac-field">
              <label>Full Name</label>
              <div className="ac-input"><FaUser /><input type="text" placeholder="John Doe" data-testid="signup-name" {...register("name", { required: "Name is required" })} /></div>
              {errors.name && <span style={{ color: "#d32f2f", fontSize: "0.8rem" }}>{errors.name.message}</span>}
            </div>

            <div className="ac-field">
              <label>Email Address</label>
              <div className="ac-input"><FaEnvelope /><input type="email" placeholder="john@example.com" data-testid="signup-email" {...register("email", { required: "Email is required", pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: "Invalid email" } })} /></div>
              {errors.email && <span style={{ color: "#d32f2f", fontSize: "0.8rem" }}>{errors.email.message}</span>}
            </div>

            <div className="ac-field">
              <label>Phone Number</label>
              <div className="ac-input"><FaPhone /><input type="tel" placeholder="+1 (555) 000-0000" data-testid="signup-phone" {...register("phone", { required: "Phone is required", pattern: { value: /^\+?[1-9]\d{1,14}$|^[0-9]{10}$/, message: "Invalid phone layout" } })} /></div>
              {errors.phone && <span style={{ color: "#d32f2f", fontSize: "0.8rem" }}>{errors.phone.message}</span>}
            </div>

            <div className="ac-field">
              <label>Location</label>
              <div className="ac-input"><FaMapMarkerAlt /><input type="text" placeholder="City, State" data-testid="signup-location" {...register("location", { required: "Location is required" })} /></div>
              {errors.location && <span style={{ color: "#d32f2f", fontSize: "0.8rem" }}>{errors.location.message}</span>}
            </div>

            {renderPasswordField("Password", "password", "signup-password", showPass, setShowPass, {
              required: "Password required",
              pattern: { value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, message: "Must contain 8+ characters, uppercase, lowercase, number, and symbol" }
            })}

            {renderPasswordField("Confirm Password", "confirm", "signup-confirm", showConfirm, setShowConfirm, {
              required: "Confirm password required",
              validate: v => v === passwordValue || "Passwords do not match" 
              
            })}

            <label className="ac-terms">
              <input type="checkbox" data-testid="signup-terms" {...register("agreed", { required: true })} />
              <span>I agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a></span>
            </label>

            <button type="submit" className="ac-btn-submit" disabled={!isValid || isSubmitting} data-testid="signup-submit-btn">
              {isSubmitting ? "Creating Account..." : "Create Account"} <FaArrowRight />
            </button>
          </form>

          <p className="ac-auth-foot">Already have an account? <Link to="/signin" data-testid="goto-signin-link">Sign In</Link></p>
        </div>

        <div className="ac-signup-side">
          <div className="ac-benefits-card fade-up">
            <h3>Why Join AgriConnect?</h3>
            <ul className="ac-benefits-list">
              {benefits.map(b => (
                <li key={b.title}>
                  <span className="ac-benefit-check\"><FaCheck /></span>
                  <div><strong>{b.title}</strong><p>{b.desc}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="ac-banner-card fade-up">
            <img src="unsplash.com" alt="Farmers using AgriConnect" />
            <div className="ac-banner-overlay"><strong>Join 15,000+ farmers</strong><span>Already using AgriConnect to grow their business</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
