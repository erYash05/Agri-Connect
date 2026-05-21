
 /* "// AgriConnect - Market Trends (Dashboard) */


import React from "react";
import { FaArrowUp, FaArrowDown } from "react-icons/fa";
import "./MarketTrend.css";

const trends = [
  { name: "Tomatoes", price: "$2.50", change: "+5.2%", up: true },
  { name: "Wheat", price: "$1.80", change: "+3.1%", up: true },
  { name: "Corn", price: "$1.20", change: "-2.0%", up: false },
  { name: "Beans", price: "$3.00", change: "+7.5%", up: true },
];

const MarketTrends = () => {
  return (
    <div className="ac-market-card" data-testid="market-trends">
      <div className="ac-market-head">
        <h3>Market Trends</h3>
        <span className="ac-live-dot"><span className="dot" /> Live</span>
      </div>
      <ul className="ac-market-list">
        {trends.map((t) => (
          <li key={t.name} className="ac-market-row" data-testid={`market-row-${t.name.toLowerCase()}`}>
            <span className="ac-market-name">{t.name}</span>
            <div className="ac-market-right">
              <span className="ac-market-price">{t.price}</span>
              <span className={`ac-market-change ${t.up ? "up" : "down"}`}>
                {t.up ? <FaArrowUp /> : <FaArrowDown />} {t.change}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MarketTrends;
 