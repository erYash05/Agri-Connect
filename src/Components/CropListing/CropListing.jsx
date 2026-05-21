
 /* "// AgriConnect - Crop Listing (Dashboard) */

import React from "react";
import { FaPlus, FaBoxOpen } from "react-icons/fa";
import "./CropListing.css";

const crops = [
  { id: 1, name: "Organic Tomatoes", qty: "200 kg available", price: "$2.50/kg", status:"Active" },
  { id: 2, name: "Fresh Wheat", qty: "1000 kg available", price: "$1.80/kg", status: "Active" },
  { id: 3, name: "Sweet Corn", qty: "300 kg available", price: "$1.20/kg", status: "Pending" },
  { id: 4, name: "Green Beans", qty: "150 kg available", price: "$3.00/kg", status: "Active" },
];

const statusClass = {
  Active: "active",
  Pending: "pending",
  Sold: "sold",
};

const CropListing = () => {
  return (
    <div className="ac-crop-card" data-testid="crop-listings">
      <div className="ac-crop-head">
        <h3>My Crop Listings</h3>
        <button className="ac-add-crop-btn" data-testid="add-crop-btn">
          <FaPlus /> Add Crop
        </button>
      </div>

      <ul className="ac-crop-list">
        {crops.map((c) => (
          <li key={c.id} className="ac-crop-row" data-testid={`crop-row-${c.id}`}>
            <div className="ac-crop-icon"><FaBoxOpen /></div>
            <div className="ac-crop-info">
              <strong>{c.name}</strong>
              <span>{c.qty}</span>
            </div>
            <div className="ac-crop-price">{c.price}</div>
            <span className={`ac-crop-status ${statusClass[c.status]}`}>{c.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CropListing;
 
