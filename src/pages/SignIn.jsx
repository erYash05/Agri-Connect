
 /*"AgriConnect - Sign In Page*/
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaEnvelope, FaLock, FaArrowRight, FaGoogle, FaFacebookF, FaLeaf } from "react-icons/fa";
import "../styles/SignIn.css";

const SignIn = () => {
  const navigate = useNavigate();
  const [remember, setRemember] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Placeholder auth handler — just navigates to dashboard
  const handleSubmit = (e) => {
    e.preventDefault();
    navigate("/dashboard");
  };

  return (
    <div className="ac-auth-page" data-testid="signin-page">
      <div className="ac-auth-card fade-up">
        <Link to="/" className="ac-auth-logo" data-testid="signin-logo">
          <span className="ac-logo-icon"><FaLeaf /></span>
          <span>AgriConnect</span>
        </Link>

        <h1 className="ac-auth-title">Sign In</h1>
        <p className="ac-auth-sub">Enter your credentials to access your account</p>

        <form className="ac-auth-form" onSubmit={handleSubmit}>
          <div className="ac-field">
            <label>Email Address</label>
            <div className="ac-input">
              <FaEnvelope />
              <input
                type="email"
                placeholder="farmer@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="signin-email-input"
                required
              />
            </div>
          </div>

          <div className="ac-field">
            <label>Password</label>
            <div className="ac-input">
              <FaLock />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="signin-password-input"
                required
              />
            </div>
          </div>

          <div className="ac-auth-row">
            <label className="ac-checkbox">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                data-testid="signin-remember"
              />
              <span>Remember me</span>
            </label>
            <a href="#" className="ac-forgot" data-testid="forgot-password-link">
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            className="ac-btn-submit"
            data-testid="signin-submit-btn"
          >
            Sign In <FaArrowRight />
          </button>
        </form>

        <div className="ac-auth-divider">
          <span>Or continue with</span>
        </div>

        <div className="ac-social-row">
          <button className="ac-social-btn" data-testid="signin-google-btn">
            <FaGoogle style={{ color: "#ea4335" }} /> Google
          </button>
          <button className="ac-social-btn" data-testid="signin-facebook-btn">
            <FaFacebookF style={{ color: "#1877f2" }} /> Facebook
          </button>
        </div>

        <p className="ac-auth-foot">
          Don't have an account?{""}
          <Link to="/signup" data-testid="goto-signup-link\">Sign Up</Link>
        </p>
      </div>
    </div>
  );
};

export default SignIn;
 