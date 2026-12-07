import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Gauge,
  Leaf,
  LockKeyhole,
  MessageCircle,
  PackageCheck,
  Route as RouteIcon,
  Search,
  Send,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Truck,
  UploadCloud,
  Warehouse,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ActivityPanel, FeatureCard, LiveStatus, Metric } from "../components/Common";
import { PriceDashboard } from "../components/PriceDashboard";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { usePreferences } from "../context/PreferencesContext";
import {
  apiRequest,
  getLocalBids,
  getLocalConnections,
  getLocalCrops,
  getLocalFinancingRequests,
  getLocalOrders,
  getLocalReceipts,
  localAcceptBid,
  localUpdateOrderStatus,
} from "../lib/api";
import { getSocket } from "../lib/socket";
import { AdminDashboard } from "./AdminDashboard";
import { PrimaryDashboard } from "./PrimaryDashboard";

function RoleSocketInbox({ role, onLiveEvent }) {
  const { session, socketStatus } = useAuth();
  const [events, setEvents] = useState([]);
  const isFarmer = role === "farmer";

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !session?.token || session?.offlineDemo) return undefined;
    const roleEventNames = isFarmer
      ? ["farmer:connectionRequest", "farmer:newBid", "order:created", "order:updated"]
      : ["buyer:connectionResponse", "buyer:counterOffer", "order:created", "order:updated"];
    const handlers = roleEventNames.map((eventName) => {
      const handler = (payload) => {
        setEvents((current) => [{ eventName, payload, at: new Date().toLocaleTimeString() }, ...current].slice(0, 6));
        onLiveEvent?.();
      };
      socket.on(eventName, handler);
      return [eventName, handler];
    });
    return () => handlers.forEach(([eventName, handler]) => socket.off(eventName, handler));
  }, [isFarmer, session?.token, session?.offlineDemo, socketStatus, onLiveEvent]);

  return (
    <section className="activity-panel">
      <h2>{isFarmer ? "Farmer live socket inbox" : "Buyer live socket inbox"}</h2>
      <div className="socket-event-list">
        {events.length === 0 ? (
          <div className="empty-state">Live bids, counter-offers, and order updates appear here in real time.</div>
        ) : (
          events.map((event, i) => (
            <div className="socket-event" key={`${event.eventName}-${event.at}-${i}`}>
              <b>{event.eventName}</b>
              <span>
                {event.payload?.message ||
                  (event.payload?.orderNo ? `Order ${event.payload.orderNo} (${event.payload.status})` : `Rs ${event.payload?.pricePerQuintal || ""}`)}
              </span>
              <small>{event.at}</small>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function FarmerDashboard() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { unreadCount, pushToast } = useNotifications();
  const [crops, setCrops] = useState([]);
  const [bids, setBids] = useState([]);
  const [orders, setOrders] = useState([]);
  const [connections, setConnections] = useState([]);
  const [recommendation, setRecommendation] = useState(null);

  const loadData = useCallback(async () => {
    if (!session?.user) return;
    if (session.offlineDemo) {
      setCrops(getLocalCrops());
      setBids(getLocalBids());
      setOrders(getLocalOrders());
      setConnections(getLocalConnections());
      return;
    }
    try {
      const [cropList, bidList, orderList, connList, rec] = await Promise.all([
        apiRequest(`/api/marketplace/crops?farmer=${encodeURIComponent(session.user._id)}`).catch(() => []),
        apiRequest("/api/marketplace/bids").catch(() => []),
        apiRequest("/api/orders").catch(() => []),
        apiRequest("/api/marketplace/connections").catch(() => []),
        apiRequest("/api/smart/farmer-recommendations?commodity=Soybean").catch(() => null),
      ]);
      setCrops(Array.isArray(cropList) ? cropList : []);
      setBids(Array.isArray(bidList) ? bidList : []);
      setOrders(Array.isArray(orderList) ? orderList : []);
      setConnections(Array.isArray(connList) ? connList : []);
      setRecommendation(rec);
    } catch {
      // Handled per request
    }
  }, [session]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleAcceptBid = async (bidId) => {
    try {
      if (session?.offlineDemo) {
        localAcceptBid(bidId);
      } else {
        await apiRequest(`/api/marketplace/bids/${bidId}/accept`, { method: "POST" });
      }
      pushToast({ type: "success", title: "Bid accepted", body: "Order created and ready for buyer escrow." });
      loadData();
      navigate("/escrow");
    } catch (err) {
      pushToast({ type: "error", title: "Could not accept bid", body: err.message });
    }
  };

  const handleRespondConnection = async (reqId, status) => {
    try {
      if (!session?.offlineDemo) {
        await apiRequest(`/api/marketplace/connections/${reqId}/respond`, {
          method: "POST",
          body: JSON.stringify({ status }),
        });
      }
      pushToast({ type: "info", title: `Request ${status}` });
      loadData();
    } catch (err) {
      pushToast({ type: "error", title: "Update failed", body: err.message });
    }
  };

  const escrowTotal = orders
    .filter((o) => ["escrow_funded", "logistics_assigned", "picked_up", "delivered", "verified"].includes(o.status))
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <Sprout size={16} /> Farmer seller studio
          </span>
          <h1>Welcome, {session?.user?.name}</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="My active listings" value={crops.length} icon={Leaf} />
        <Metric label="Open buyer bids" value={bids.filter((b) => b.status === "pending").length} icon={MessageCircle} />
        <Metric label="Escrow awaiting delivery" value={`Rs ${escrowTotal.toLocaleString()}`} icon={LockKeyhole} />
        <Metric label="Trust score / Alerts" value={`${session?.user?.trustScore || 82}/100 (${unreadCount})`} icon={ShieldCheck} />
      </section>

      <section className="two-col">
        <section className="chart-panel">
          <div className="section-heading inline">
            <div>
              <span className="eyebrow">
                <UploadCloud size={16} /> Harvest to sale
              </span>
              <h2>Manage your crops & sales</h2>
            </div>
            <Link className="primary small" to="/farmer/upload-crop">
              + Upload crop
            </Link>
          </div>
          <div className="farmer-actions">
            <Link className="action-tile" to="/farmer/upload-crop">
              <CheckCircle2 size={18} /> List new harvest lot
            </Link>
            <Link className="action-tile" to="/negotiate">
              <CheckCircle2 size={18} /> Buyer chat rooms ({connections.length})
            </Link>
            <Link className="action-tile" to="/warehouse">
              <CheckCircle2 size={18} /> Warehouse receipts & loans
            </Link>
            <Link className="action-tile" to="/escrow">
              <CheckCircle2 size={18} /> Track orders & payouts ({orders.length})
            </Link>
          </div>
          {recommendation?.advice && (
            <div className="form-success" style={{ marginTop: 14 }}>
              <Gauge size={16} style={{ display: "inline", marginRight: 6 }} />
              {recommendation.advice}
            </div>
          )}
        </section>
        <RoleSocketInbox role="farmer" onLiveEvent={loadData} />
      </section>

      <section className="two-col">
        <section className="activity-panel">
          <h2>My listed crops ({crops.length})</h2>
          {crops.length === 0 ? (
            <div className="empty-state">
              You have not listed any crops yet. <Link to="/farmer/upload-crop" style={{ color: "var(--leaf)", fontWeight: 800 }}>Upload your first crop</Link>
            </div>
          ) : (
            crops.slice(0, 5).map((c) => (
              <Link className="activity-row" key={c._id} to={`/crop/${c._id}`}>
                <Leaf size={18} />
                <div>
                  <b>
                    {c.commodity} {c.variety} — Rs {c.expectedPrice}/q
                  </b>
                  <span>
                    {c.quantityQuintal} quintals | Grade {c.grade} | Status: {c.status}
                  </span>
                </div>
                <ChevronRight size={18} />
              </Link>
            ))
          )}
        </section>

        <section className="activity-panel">
          <h2>Incoming buyer bids & requests</h2>
          {bids.length === 0 && connections.length === 0 ? (
            <div className="empty-state">No bids or connection requests yet.</div>
          ) : (
            <>
              {bids.slice(0, 4).map((bid) => {
                const bidCropId = bid.cropListing?._id || bid.cropListing;
                const bidBuyerId = bid.buyer?._id || bid.buyer;
                const roomId = `crop:${bidCropId}:buyer:${bidBuyerId}`;
                return (
                  <div className="activity-row" key={bid._id}>
                    <ShoppingBasket size={18} />
                    <div>
                      <b>
                        {bid.cropListing?.commodity || "Crop"} — Rs {bid.pricePerQuintal}/q ({bid.quantityQuintal} q)
                      </b>
                      <span>
                        Buyer: {bid.buyer?.name || "Buyer"} | Status: {bid.status}
                      </span>
                    </div>
                    <div className="card-actions" style={{ marginTop: 0 }}>
                      <Link
                        className="secondary small"
                        to={`/negotiate/${encodeURIComponent(roomId)}?cropId=${encodeURIComponent(bidCropId || "")}`}
                      >
                        Negotiate
                      </Link>
                      {bid.status === "pending" && (
                        <button type="button" className="primary small" onClick={() => handleAcceptBid(bid._id)}>
                          Accept
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {connections.slice(0, 3).map((conn) => (
                <div className="activity-row" key={conn._id}>
                  <MessageCircle size={18} />
                  <div>
                    <b>
                      {conn.buyer?.name || "Buyer"} — {conn.cropListing?.commodity || "Crop"} ({conn.status})
                    </b>
                    <span>{conn.message || "Buyer wants to negotiate"}</span>
                  </div>
                  <div className="card-actions" style={{ marginTop: 0 }}>
                    {conn.status === "pending" && (
                      <button type="button" className="primary small" onClick={() => handleRespondConnection(conn._id, "accepted")}>
                        Accept
                      </button>
                    )}
                    <Link
                      className="secondary small"
                      to={`/negotiate/${encodeURIComponent(conn.roomId)}?cropId=${encodeURIComponent(conn.cropListing?._id || conn.cropListing || "")}`}
                    >
                      Open chat
                    </Link>
                  </div>
                </div>
              ))}
            </>
          )}
        </section>
      </section>

      <section className="two-col">
        <PriceDashboard initialCommodity="Soybean" />
        <ActivityPanel />
      </section>
    </main>
  );
}

export function BuyerDashboard() {
  const { session } = useAuth();
  const { pushToast } = useNotifications();
  const [crops, setCrops] = useState([]);
  const [bids, setBids] = useState([]);
  const [connections, setConnections] = useState([]);
  const [orders, setOrders] = useState([]);

  const loadBuyerData = useCallback(() => {
    if (!session?.user) return;
    if (session.offlineDemo) {
      setCrops(getLocalCrops());
      setBids(getLocalBids());
      setConnections(getLocalConnections());
      setOrders(getLocalOrders());
      return;
    }
    Promise.all([
      apiRequest("/api/marketplace/crops").catch(() => []),
      apiRequest("/api/marketplace/bids").catch(() => []),
      apiRequest("/api/marketplace/connections").catch(() => []),
      apiRequest("/api/orders").catch(() => []),
    ]).then(([cropList, bidList, connList, orderList]) => {
      setCrops(Array.isArray(cropList) ? cropList : []);
      setBids(Array.isArray(bidList) ? bidList : []);
      setConnections(Array.isArray(connList) ? connList : []);
      setOrders(Array.isArray(orderList) ? orderList : []);
    });
  }, [session]);

  useEffect(() => {
    const timer = setTimeout(loadBuyerData, 0);
    return () => clearTimeout(timer);
  }, [loadBuyerData]);

  const acceptCounterOffer = async (bidId) => {
    try {
      await apiRequest(`/api/marketplace/bids/${bidId}/accept`, { method: "POST" });
      pushToast({ type: "success", title: "Counter offer accepted", body: "Order created. Please fund escrow." });
      loadBuyerData();
    } catch (err) {
      pushToast({ type: "error", title: "Could not accept", body: err.message });
    }
  };

  const fundedEscrow = orders
    .filter((o) => ["escrow_funded", "logistics_assigned", "picked_up", "delivered", "verified"].includes(o.status))
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <ShoppingBasket size={16} /> Buyer procurement hub
          </span>
          <h1>Welcome, {session?.user?.name}</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="Available crops" value={crops.length} icon={Search} />
        <Metric label="My active bids" value={bids.length} icon={MessageCircle} />
        <Metric label="Escrow held" value={`Rs ${fundedEscrow.toLocaleString()}`} icon={LockKeyhole} />
        <Metric label="My orders" value={orders.length} icon={Truck} />
      </section>

      <section className="two-col">
        <section className="chart-panel">
          <div className="section-heading inline">
            <div>
              <span className="eyebrow">
                <ShoppingBasket size={16} /> Procurement workflow
              </span>
              <h2>Source crops directly</h2>
            </div>
            <Link className="primary small" to="/marketplace">
              Browse marketplace
            </Link>
          </div>
          <div className="farmer-actions">
            <Link className="action-tile" to="/marketplace">
              <Search size={18} /> Discover verified lots
            </Link>
            <Link className="action-tile" to="/negotiate">
              <MessageCircle size={18} /> Active chats ({connections.length})
            </Link>
            <Link className="action-tile" to="/escrow">
              <LockKeyhole size={18} /> Fund escrow & complete orders
            </Link>
            <Link className="action-tile" to="/escrow">
              <PackageCheck size={18} /> Confirm crop delivery
            </Link>
          </div>
        </section>
        <RoleSocketInbox role="buyer" onLiveEvent={loadBuyerData} />
      </section>

      <section className="two-col">
        <section className="activity-panel">
          <h2>My bids & counter-offers</h2>
          {bids.length === 0 ? (
            <div className="empty-state">
              No bids submitted yet. <Link to="/marketplace" style={{ color: "var(--leaf)", fontWeight: 800 }}>Explore crops</Link>
            </div>
          ) : (
            bids.slice(0, 5).map((bid) => {
              const bidCropId = bid.cropListing?._id || bid.cropListing;
              const roomId = `crop:${bidCropId}:buyer:${session.user._id}`;
              return (
                <div className="activity-row" key={bid._id}>
                  <Send size={18} />
                  <div>
                    <b>
                      {bid.cropListing?.commodity || "Crop"} — Rs {bid.pricePerQuintal}/q ({bid.quantityQuintal} q)
                    </b>
                    <span>
                      Farmer: {bid.farmer?.name || "Farmer"} | Status: {bid.status}
                    </span>
                  </div>
                  <div className="card-actions" style={{ marginTop: 0 }}>
                    <Link className="secondary small" to={`/negotiate/${encodeURIComponent(roomId)}?cropId=${encodeURIComponent(bidCropId || "")}`}>
                      Chat
                    </Link>
                    {bid.status === "countered" && (
                      <button type="button" className="primary small" onClick={() => acceptCounterOffer(bid._id)}>
                        Accept counter
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>

        <section className="activity-panel">
          <h2>Procurement orders ({orders.length})</h2>
          {orders.length === 0 ? (
            <div className="empty-state">No orders yet. Place a bid in Negotiation to create an order.</div>
          ) : (
            orders.slice(0, 5).map((order) => (
              <Link className="activity-row" key={order._id} to={`/escrow?orderId=${encodeURIComponent(order._id)}`}>
                <ShoppingBasket size={20} />
                <div>
                  <b>
                    {order.orderNo} — Rs {Number(order.totalAmount || 0).toLocaleString()}
                  </b>
                  <span>
                    Status: {order.status} | {order.cropListing?.commodity || "Crop"}
                  </span>
                </div>
                <ChevronRight size={18} />
              </Link>
            ))
          )}
        </section>
      </section>

      <section className="two-col">
        <PriceDashboard />
        <ActivityPanel />
      </section>
    </main>
  );
}

export function ServiceProviderDashboard() {
  const { session } = useAuth();
  const { pushToast } = useNotifications();
  const [orders, setOrders] = useState([]);
  const [routeInput, setRouteInput] = useState({ from: "Sanwer", to: "Indore Mandi", stops: "Dewas" });
  const [routeResult, setRouteResult] = useState(null);

  const loadOrders = useCallback(() => {
    if (!session?.user) return;
    if (session.offlineDemo) {
      setOrders(getLocalOrders());
      return;
    }
    apiRequest("/api/orders")
      .then((o) => setOrders(Array.isArray(o) ? o : []))
      .catch(() => setOrders([]));
  }, [session]);

  useEffect(() => {
    const timer = setTimeout(loadOrders, 0);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  const updateDelivery = async (orderId, status, label) => {
    try {
      if (session?.offlineDemo) {
        localUpdateOrderStatus(orderId, status, label);
      } else {
        await apiRequest(`/api/orders/${orderId}/tracking`, {
          method: "POST",
          body: JSON.stringify({ status, label, location: routeInput.to || "Destination" }),
        });
      }
      pushToast({ type: "success", title: "Delivery updated", body: `Order marked ${status}.` });
      loadOrders();
    } catch (err) {
      pushToast({ type: "error", title: "Tracking update failed", body: err.message });
    }
  };

  const optimizeRoute = async (e) => {
    e.preventDefault();
    const stops = routeInput.stops.split(",").map((s) => s.trim()).filter(Boolean);
    if (session?.offlineDemo) {
      setRouteResult({
        optimizedPath: [routeInput.from, ...stops, routeInput.to],
        estimatedDistanceKm: 42 + stops.length * 11,
        estimatedSavingsPercent: 12,
      });
      return;
    }
    try {
      const data = await apiRequest("/api/smart/route-optimization", {
        method: "POST",
        body: JSON.stringify({ from: routeInput.from, to: routeInput.to, stops }),
      });
      setRouteResult(data);
    } catch (err) {
      pushToast({ type: "error", title: "Route optimization failed", body: err.message });
    }
  };

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <Truck size={16} /> Logistics & quality partner
          </span>
          <h1>Service Provider Dashboard</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="Assigned orders" value={orders.length} icon={Truck} />
        <Metric label="Pending pickup" value={orders.filter((o) => o.status === "logistics_assigned").length} icon={PackageCheck} />
        <Metric label="Delivered / completed" value={orders.filter((o) => ["delivered", "completed"].includes(o.status)).length} icon={CheckCircle2} />
        <Metric label="Fee cap" value="2.5% max" icon={ShieldCheck} />
      </section>

      <section className="two-col">
        <section className="activity-panel">
          <h2>Assigned deliveries ({orders.length})</h2>
          {orders.length === 0 ? (
            <div className="empty-state">No logistics jobs assigned to you yet.</div>
          ) : (
            orders.map((order) => (
              <div className="activity-row" key={order._id}>
                <Truck size={18} />
                <div>
                  <b>
                    {order.orderNo} — {order.cropListing?.commodity || "Crop"} ({order.quantityQuintal} q)
                  </b>
                  <span>
                    Status: {order.status} | {order.delivery?.pickupAddress || "Farm"} → {order.delivery?.dropAddress || "Buyer"}
                  </span>
                </div>
                <div className="card-actions" style={{ marginTop: 0 }}>
                  {order.status === "logistics_assigned" && (
                    <button type="button" className="secondary small" onClick={() => updateDelivery(order._id, "picked_up", "Picked up from farm")}>
                      Mark Picked Up
                    </button>
                  )}
                  {["logistics_assigned", "picked_up", "escrow_funded"].includes(order.status) && (
                    <button type="button" className="primary small" onClick={() => updateDelivery(order._id, "delivered", "Delivered to buyer")}>
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>

        <section className="chart-panel">
          <h2>Smart route optimizer</h2>
          <form className="auth-form-grid" onSubmit={optimizeRoute}>
            <input value={routeInput.from} onChange={(e) => setRouteInput((r) => ({ ...r, from: e.target.value }))} placeholder="Pickup location" />
            <input value={routeInput.stops} onChange={(e) => setRouteInput((r) => ({ ...r, stops: e.target.value }))} placeholder="Stops (comma separated)" />
            <input value={routeInput.to} onChange={(e) => setRouteInput((r) => ({ ...r, to: e.target.value }))} placeholder="Drop mandi / warehouse" />
            <button type="submit" className="primary">
              <RouteIcon size={16} /> Optimize route
            </button>
          </form>
          {routeResult && (
            <div className="form-success" style={{ marginTop: 12 }}>
              Path: {routeResult.optimizedPath?.join(" -> ")} | {routeResult.estimatedDistanceKm} km (Save ~{routeResult.estimatedSavingsPercent}%)
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

export function WarehousePartnerDashboard() {
  const { session } = useAuth();
  const [receipts, setReceipts] = useState([]);

  useEffect(() => {
    if (!session?.user) return;
    if (session.offlineDemo) {
      Promise.resolve().then(() => setReceipts(getLocalReceipts()));
      return;
    }
    apiRequest("/api/warehouse/receipts")
      .then((r) => setReceipts(Array.isArray(r) ? r : []))
      .catch(() => setReceipts([]));
  }, [session]);

  const totalQuintals = receipts.reduce((sum, r) => sum + Number(r.quantityQuintal || 0), 0);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <Warehouse size={16} /> Warehouse operations
          </span>
          <h1>Warehouse Partner Dashboard</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="Issued receipts" value={receipts.length} icon={Warehouse} />
        <Metric label="Stored volume" value={`${totalQuintals} q`} icon={Leaf} />
        <Metric label="Trust score" value={`${session?.user?.trustScore || 95}/100`} icon={ShieldCheck} />
        <Metric label="Credit ratio" value="70% LTV" icon={CircleDollarSign} />
      </section>

      <section className="two-col">
        <section className="activity-panel">
          <div className="section-heading inline">
            <h2>Recent warehouse receipts</h2>
            <Link className="primary small" to="/warehouse">
              Issue receipt
            </Link>
          </div>
          {receipts.length === 0 ? (
            <div className="empty-state">No receipts issued yet.</div>
          ) : (
            receipts.slice(0, 6).map((r) => (
              <div className="activity-row" key={r._id}>
                <Warehouse size={18} />
                <div>
                  <b>
                    {r.receiptNo} — {r.commodity} ({r.quantityQuintal} q)
                  </b>
                  <span>
                    Value: Rs {Number(r.marketValue || 0).toLocaleString()} | Status: {r.financingEligibility?.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </section>
        <ActivityPanel />
      </section>
    </main>
  );
}

export function FinancePartnerDashboard() {
  const { session } = useAuth();
  const { pushToast } = useNotifications();
  const [requests, setRequests] = useState([]);

  const loadRequests = useCallback(() => {
    if (!session?.user) return;
    if (session.offlineDemo) {
      setRequests(getLocalFinancingRequests());
      return;
    }
    apiRequest("/api/warehouse/financing-requests")
      .then((f) => setRequests(Array.isArray(f) ? f : []))
      .catch(() => setRequests([]));
  }, [session]);

  useEffect(() => {
    const timer = setTimeout(loadRequests, 0);
    return () => clearTimeout(timer);
  }, [loadRequests]);

  const reviewRequest = async (id, status) => {
    try {
      await apiRequest(`/api/warehouse/financing-requests/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      pushToast({ type: "success", title: `Loan request ${status}` });
      loadRequests();
    } catch (err) {
      pushToast({ type: "error", title: "Review failed", body: err.message });
    }
  };

  const totalRequested = requests.reduce((sum, r) => sum + Number(r.requestedAmount || 0), 0);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <Building2 size={16} /> WRS credit & lending
          </span>
          <h1>Finance Partner Dashboard</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="Financing requests" value={requests.length} icon={CircleDollarSign} />
        <Metric label="Pending review" value={requests.filter((r) => r.status === "requested").length} icon={Gauge} />
        <Metric label="Total requested" value={`Rs ${totalRequested.toLocaleString()}`} icon={LockKeyhole} />
        <Metric label="Max LTV" value="70% receipt value" icon={ShieldCheck} />
      </section>

      <section className="two-col">
        <section className="activity-panel">
          <h2>WRS loan queue</h2>
          {requests.length === 0 ? (
            <div className="empty-state">No financing requests submitted yet.</div>
          ) : (
            requests.map((req) => (
              <div className="activity-row" key={req._id}>
                <CircleDollarSign size={18} />
                <div>
                  <b>
                    Rs {Number(req.requestedAmount || 0).toLocaleString()} ({req.status})
                  </b>
                  <span>
                    Farmer: {req.farmer?.name || "Farmer"} | Receipt: {req.receipt?.receiptNo || req.receipt}
                  </span>
                </div>
                {req.status === "requested" && !session?.offlineDemo && (
                  <div className="card-actions" style={{ marginTop: 0 }}>
                    <button type="button" className="primary small" onClick={() => reviewRequest(req._id, "approved")}>
                      Approve
                    </button>
                    <button type="button" className="secondary small" onClick={() => reviewRequest(req._id, "rejected")}>
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
        <section className="activity-panel">
          <h2>Warehouse & calculator</h2>
          <Link className="activity-row" to="/warehouse">
            <Warehouse size={20} />
            <div>
              <b>Inspect WRS receipts & forecasts</b>
              <span>Verify collateral value before disbursement</span>
            </div>
            <ChevronRight size={18} />
          </Link>
        </section>
      </section>
    </main>
  );
}

export function DashboardEntry() {
  const { session } = useAuth();
  if (!session?.user) return <PrimaryDashboard />;
  return <DashboardView role={session.user.role} />;
}

export function RoleDashboard() {
  const { session } = useAuth();
  const { t } = usePreferences();

  if (!session?.user) return <PrimaryDashboard />;
  return <DashboardView role={session.user.role} key={`${session.user.role}-${t.app}`} />;
}

function DashboardView({ role }) {
  if (role === "farmer") return <FarmerDashboard />;
  if (role === "buyer") return <BuyerDashboard />;
  if (role === "admin") return <AdminDashboard />;
  if (role === "warehousePartner") return <WarehousePartnerDashboard />;
  if (role === "financePartner") return <FinancePartnerDashboard />;
  return <ServiceProviderDashboard />;
}
