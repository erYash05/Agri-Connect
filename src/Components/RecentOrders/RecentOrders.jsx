 /*// AgriConnect - Recent Orders Table (Dashboard) */


import React from "react";
import "./RecentOrders.css";

const orders = [
  { id: 1, buyer: "Fresh Market Co.", product: "Organic Tomatoes", qty: "50 kg", amount: "$125", status: "Delivered" },
  { id: 2, buyer: "Green Grocery", product: "Fresh Wheat", qty: "200 kg", amount: "$360", status: "Pending" },
  { id: 3, buyer: "Local Store", product: "Sweet Corn", qty: "100 kg", amount: "$120", status: "Confirmed" },
  { id: 4, buyer: "Veggie Hub", product: "Green Beans", qty: "30 kg", amount: "$90", status: "Delivered" },
];

const statusClass = {
  Delivered: "delivered",
  Pending: "pending",
  Confirmed: "confirmed",
};

const RecentOrders = () => {
  return (
    <div className="ac-orders-card" data-testid="recent-orders">
      <div className="ac-orders-head">
        <h3>Recent Orders</h3>
        <button className="ac-link-btn" data-testid="view-all-orders">View all</button>
      </div>

      <div className="ac-orders-table-wrap">
        <table className="ac-orders-table">
          <thead>
            <tr>
              <th>Buyer</th>
              <th>Product</th>
              <th>Quantity</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} data-testid={`order-row-${o.id}`}>
                <td>{o.buyer}</td>
                <td>{o.product}</td>
                <td>{o.qty}</td>
                <td><strong>{o.amount}</strong></td>
                <td>
                  <span className={`ac-status ${statusClass[o.status]}`}>
                    {o.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RecentOrders;
 