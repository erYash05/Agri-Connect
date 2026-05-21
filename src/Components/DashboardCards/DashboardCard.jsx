
 /*"// AgriConnect - Dashboard Stats Cards */ 


import React from "react";
import { FaBoxOpen, FaChartLine, FaUsers, FaCommentDots } from "react-icons/fa";
import "./DashboardCard.css";

const stats = [
  { id: "listings", label: "Active Listings", value: "24", growth: "+12%", up: true, icon: <FaBoxOpen />, color: "green" },
  { id: "sales", label: "Total Sales", value: "$12,450", growth: "+8%", up: true, icon: <FaChartLine />, color: "blue" },
  { id: "buyers", label: "Active Buyers", value: "48", growth: "+4", up: true, icon: <FaUsers />, color: "orange" },
  { id: "messages", label: "Messages", value: "12", growth: "1 new", up: true, icon: <FaCommentDots />, color: "purple" },
];

const DashboardCards = () => {
  return (
    <div className="ac-dash-cards" data-testid="dashboard-cards">
      {stats.map((s) => (
        <div key={s.id} className="ac-dash-card" data-testid={`dash-card-${s.id}`}>
          <div className={`ac-dash-icon ac-dash-icon-${s.color}`}>{s.icon}</div>
          <div className="ac-dash-info">
            <span className="ac-dash-value">{s.value}</span>
            <span className="ac-dash-label">{s.label}</span>
          </div>
          <span className={`ac-dash-growth ac-dash-growth-${s.color}`}>{s.growth}</span>
        </div>
      ))}
    </div>
  );
};

export default DashboardCards;
 