
 /*AgriConnect - Weather Card (Dashboard)  */

import React from "react";
import { FaCloudSun, FaTint, FaWind, FaCloudRain } from "react-icons/fa";
import "./WeatherCard.css";

const WeatherCard = () => {
  return (
    <div className="ac-weather-card" data-testid="weather-card">
      <div className="ac-weather-left">
        <div className="ac-weather-head">
          <FaCloudSun />
          <span>Today's Weather</span>
        </div>
        <div className="ac-weather-temp">28°C</div>
        <div className="ac-weather-cond">Partly Cloudy — Good for Harvesting</div>
      </div>

      <div className="ac-weather-stats">
        <div className="ac-weather-stat">
          <FaTint />
          <div>
            <span className="ac-ws-label">Humidity</span>
            <strong className="ac-ws-value">65%</strong>
          </div>
        </div>
        <div className="ac-weather-stat">
          <FaWind />
          <div>
            <span className="ac-ws-label">Wind</span>
            <strong className="ac-ws-value">12 km/h</strong>
          </div>
        </div>
        <div className="ac-weather-stat">
          <FaCloudRain />
          <div>
            <span className="ac-ws-label">Precipitation</span>
            <strong className="ac-ws-value">10%</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeatherCard;
 