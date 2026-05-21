
 /*"// AgriConnect - Marketplace / Home */


import React, { useState } from "react";
import { FaSearch } from "react-icons/fa";
import Navbar from "../components/Navbar/Navbar.jsx";
import ProductCard from "../components/ProductCard/ProductCard.jsx";
import Footer from "../components/Footer/Footer.jsx";
import "../styles/HomePage.css";

const allProducts = [
  { id: 1, name: "Organic Tomatoes", category: "Vegetables", price: "2.50", rating: 4.8, location: "Green Valley Farm, California", stock: "In Stock", image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80" },
  { id: 2, name: "Fresh Wheat", category: "Grains", price: "1.80", rating: 4.7, location: "Sunny Acres, Kansas", stock: "In Stock", image: "https://images.unsplash.com/photo-1568689983333-7ed0f6e1aae3?auto=format&fit=crop&w=800&q=80" },
  { id: 3, name: "Sweet Corn", category: "Vegetables", price: "1.20", rating: 4.6, location: "Maple Ridge, Iowa", stock: "Low Stock", image: "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80" },
  { id: 4, name: "Green Beans", category: "Vegetables", price: "3.0", rating: 4.9, location: "Cedar Creek, Oregon", stock: "In Stock", image: "https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?auto=format&fit=crop&w=800&q=80" },
  { id: 5, name: "Red Apples", category: "Fruits", price: "2.20", rating: 4.8, location: "Orchard Hills, Washington", stock: "In Stock", image: "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?auto=format&fit=crop&w=800&q=80" },
  { id: 6, name: "Fresh Carrots", category: "Vegetables", price: "1.50", rating: 4.7, location: "Sunrise Farm, Texas", stock: "In Stock", image: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80" },
];

const tabs = ["All Products", "Vegetables", "Fruits"];

const HomePage = () => {
  const [activeTab, setActiveTab] = useState("All Products");
  const [showAll, setShowAll] = useState(false);
  const [search, setSearch] = useState("");

  // Filter by tab + search
  const filtered = allProducts.filter((p) => {
    const okTab = activeTab === "All Products" || p.category === activeTab;
    const okSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return okTab && okSearch;
  });

  // Initially show only first 3
  const visible = showAll ? filtered : filtered.slice(0, 3);

  return (
    <div className="ac-home" data-testid="home-page">
      <Navbar variant="marketplace" />

      {/* Search section */}
      <section className="ac-search-section" data-testid="search-section">
        <div className="ac-container">
          <h1 className="ac-search-title">Fresh from Farm to Your Door</h1>
          <p className="ac-search-sub">Browse quality produce directly from local farmers.</p>

          <div className="ac-search-bar">
            <FaSearch className="ac-search-icon" />
            <input
              type="text"
              placeholder="Search for vegetables, fruits, grains..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="search-input"
            />
            <button className="ac-search-btn" data-testid="search-btn">Search</button>
          </div>
        </div>
      </section>

      {/* Filter tabs */}
      <section className="ac-tabs-section">
        <div className="ac-container ac-tabs-row">
          {tabs.map((t) => (
            <button
              key={t}
              className={`ac-tab ${activeTab === t ? "active" : ""}`}
              onClick={() => { setActiveTab(t); setShowAll(false); }}
              data-testid={`tab-${t.toLowerCase().replace(/ /g, "-")}`}
            >
              {t}
            </button>
          ))}
          <span className="ac-tab-count">{filtered.length} products</span>
        </div>
      </section>

      {/* Product grid */}
      <section className="ac-products-section" data-testid="products-section">
        <div className="ac-container">
          <div className="ac-products-grid\">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {!showAll && filtered.length > 3 && (
            <div className="ac-load-more-wrap">
              <button
                className="ac-load-more"
                onClick={() => setShowAll(true)}
                data-testid="load-more-btn"
              >
                Load More Products
              </button>
            </div>
          )}

          {filtered.length === 0 && (
            <p className="ac-empty">No products found.</p>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
 