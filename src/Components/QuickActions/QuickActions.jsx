
/* AgriConnect - Quick Actions (Dashboard) */


import React from "react";
import { FaPlusCircle, FaChartLine, FaCommentDots } from "react-icons/fa";
import "./QuickActions.css";

const actions = [
  { id: "add", label: "Add New Crop", icon: <FaPlusCircle />, color: "green" },
  { id: "analytics", label: "View Analytics", icon: <FaChartLine />, color: "blue" },
  { id: "messages", label: "Messages", icon: <FaCommentDots />, color: "orange" },
];

const QuickActions = () => {
  return (
    <div className="ac-qa-card" data-testid="quick-actions">
      <h3 className="ac-qa-title">Quick Actions</h3>
      <div className="ac-qa-list">
        {actions.map((a) => (
          <button
            key={a.id}
            className={`ac-qa-btn ac-qa-${a.color}`}
            data-testid={`quick-action-${a.id}`}
          >
            <span className="ac-qa-icon">{a.icon}</span>
            <span>{a.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;
 