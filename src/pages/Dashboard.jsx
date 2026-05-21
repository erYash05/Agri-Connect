
 /*"// AgriConnect - Dashboard*/

import React from "react";
import { useNavigate } from "react-router-dom";
import { FaLeaf, FaBell, FaSignOutAlt } from "react-icons/fa";
import DashboardCards from "../Components/DashboardCards/DashboardCard.jsx";
import WeatherCard from "../Components/WeatherCard/WeatherCard.jsx";
import CropListing from "../Components/CropListing/CropListing.jsx";
import QuickActions from "../Components/QuickActions/QuickActions.jsx";
import MarketTrends from "../Components/MarketTrend/MarketTrend.jsx";
import RecentOrders from "../Components/RecentOrders/RecentOrders.jsx";
import "../styles/Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();
  return (
    <div className="ac-dashboard" data-testid="dashboard-page">
      {/* Top bar */}
      <header className="ac-dash-bar">
        <div className="ac-container ac-dash-bar-inner">
          <div className="ac-logo" onClick={() => navigate("/")}>
            <span className="ac-logo-icon"><FaLeaf /></span>
            <span className="ac-logo-text">AgriConnect</span>
          </div>

          <div className="ac-dash-bar-right">
            <button className="ac-bell" data-testid="notif-btn" aria-label="Notifications">
              <FaBell />
              <span className="ac-bell-dot" />
            </button>
            <div className="ac-avatar" data-testid="user-avatar">JD</div>
            <button
              className="ac-btn ac-btn-ghost ac-logout"
              onClick={() => navigate("/")}
              data-testid="dashboard-logout"
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="ac-container ac-dash-main">
        {/* Welcome */}
        <div className="ac-welcome fade-up">
          <h1>Welcome back <span className="ac-wave">👋</span></h1>
          <p>Here's what's happening with your farm today.</p>
        </div>

        {/* Stat cards */}
        <DashboardCards />

        {/* Weather */}
        <div className="ac-dash-section">
          <WeatherCard />
        </div>

        {/* Two columns */}
        <div className="ac-dash-grid">
          <div className="ac-dash-col-main">
            <CropListing />
            <RecentOrders />
          </div>
          <div className="ac-dash-col-side">
            <QuickActions />
            <MarketTrends />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
 