
 /*AgriConnect - Product Card (Marketplace) */


import React, { useState } from "react";
import { FaStar, FaHeart, FaRegHeart, FaMapMarkerAlt, FaPlus } from "react-icons/fa";
import "./ProductCard.css";

const ProductCard = ({ product }) => {
  const [fav, setFav] = useState(false);
  const [added, setAdded] = useState(false);

  return (
    <div className="ac-product-card" data-testid={`product-card-${product.id}`}>
      <div className="ac-product-image-wrap">
        <img
          src={product.image}
          alt={product.name}
          className="ac-product-image"
        />
        <span
          className={`ac-stock-badge ${product.stock === "In Stock" ? "in" : "low"}`}
          data-testid={`product-stock-${product.id}`}
        >
          {product.stock}
        </span>
        <button
          className="ac-fav-btn"
          onClick={() => setFav(!fav)}
          aria-label="Favorite"
          data-testid={`product-fav-${product.id}`}
        >
          {fav ? <FaHeart color="#ef4444" /> : <FaRegHeart />}
        </button>
      </div>

      <div className="ac-product-body">
        <div className="ac-product-row">
          <h3 className="ac-product-title">{product.name}</h3>
          <span className="ac-product-rating">
            <FaStar /> {product.rating}
          </span>
        </div>

        <div className="ac-product-loc">
          <FaMapMarkerAlt /> {product.location}
        </div>

        <div className="ac-product-foot">
          <div>
            <span className="ac-product-price">${product.price}</span>
            <span className="ac-product-unit">/kg</span>
          </div>
          <button
            className="ac-add-btn"
            onClick={() => setAdded(!added)}
            data-testid={`product-add-${product.id}`}
          >
            <FaPlus /> {added ? "Added" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
 