import { useCallback, useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  ChevronRight,
  Gauge,
  Leaf,
  LockKeyhole,
  MessageCircle,
  Phone,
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
import { Link, useNavigate, useParams } from "react-router-dom";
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
} from "../lib/api";
import { getSocket } from "../lib/socket";
import { AdminDashboard } from "./AdminDashboard";
import { PrimaryDashboard } from "./PrimaryDashboard";

function RoleSocketInbox({ role }) {
  const { session } = useAuth();
  const [events, setEvents] = useState([]);
  const isFarmer = role === "farmer";

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !session?.token) return undefined;
    const roleEventNames = isFarmer
      ? ["farmer:connectionRequest", "farmer:newBid"]
      : ["buyer:connectionResponse", "buyer:counterOffer", "buyer:requestSent", "buyer:bidSent"];
    const handlers = roleEventNames.map((eventName) => {
      const handler = (payload) =>
        setEvents((current) => [{ eventName, payload, at: new Date().toLocaleTimeString() }, ...current].slice(0, 6));
      socket.on(eventName, handler);
      return [eventName, handler];
    });
    return () => handlers.forEach(([eventName, handler]) => socket.off(eventName, handler));
  }, [isFarmer, session?.token]);

  return (
    <section className="activity-panel">
      <h2>{isFarmer ? "Farmer live socket inbox" : "Buyer live socket inbox"}</h2>
      <div className="socket-event-list">
        {events.length === 0 ? (
          <div className="empty-state">Live bids and connection updates will appear here in real time.</div>
        ) : (
          events.map((event, i) => (
            <div className="socket-event" key={`${event.eventName}-${event.at}-${i}`}>
              <b>{event.eventName}</b>
              <span>{event.payload?.message || `Rs ${event.payload?.pricePerQuintal || ""}`}</span>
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
      pushToast({ type: "success", title: "Bid accepted", body: "Order created and ready for escrow." });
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
            <Sprout size={16} /> Farmer workspace
          </span>
          <h1>Farmer Dashboard</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="Active crop listings" value={crops.length} icon={Leaf} />
        <Metric label="Pending bids & requests" value={bids.filter((b) => b.status === "pending").length + connections.length} icon={MessageCircle} />
        <Metric label="Escrow awaiting release" value={`Rs ${escrowTotal.toLocaleString()}`} icon={LockKeyhole} />
        <Metric label="Trust score / Alerts" value={`${session?.user?.trustScore || 82}/100 (${unreadCount})`} icon={ShieldCheck} />
      </section>

      <section className="two-col">
        <section className="chart-panel">
          <div className="section-heading inline">
            <div>
              <span className="eyebrow">
                <UploadCloud size={16} /> Crop listing flow
              </span>
              <h2>Sell directly today</h2>
            </div>
            <Link className="primary small" to="/farmer/upload-crop">
              Upload crop
            </Link>
          </div>
          <div className="farmer-actions">
            <Link className="action-tile" to="/farmer/upload-crop">
              <CheckCircle2 size={18} /> Add crop & media
            </Link>
            <Link className="action-tile" to="/marketplace">
              <CheckCircle2 size={18} /> Browse active listings
            </Link>
            <Link className="action-tile" to="/warehouse">
              <CheckCircle2 size={18} /> Warehouse receipts
            </Link>
            <Link className="action-tile" to="/negotiate">
              <CheckCircle2 size={18} /> Open negotiation
            </Link>
          </div>
          {recommendation?.advice && (
            <div className="form-success" style={{ marginTop: 14 }}>
              <Gauge size={16} style={{ display: "inline", marginRight: 6 }} />
              {recommendation.advice}
            </div>
          )}
        </section>
        <RoleSocketInbox role="farmer" />
      </section>

      <section className="two-col">
        <PriceDashboard initialCommodity="Soybean" />
        <section className="activity-panel">
          <h2>Incoming buyer bids & requests</h2>
          {bids.length === 0 && connections.length === 0 ? (
            <div className="empty-state">No bids or connection requests yet.</div>
          ) : (
            <>
              {bids.slice(0, 4).map((bid) => (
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
                  {bid.status === "pending" && (
                    <button type="button" className="primary small" onClick={() => handleAcceptBid(bid._id)}>
                      Accept
                    </button>
                  )}
                </div>
              ))}
              {connections.slice(0, 3).map((conn) => (
                <div className="activity-row" key={conn._id}>
                  <MessageCircle size={18} />
                  <div>
                    <b>Connection ({conn.status})</b>
                    <span>{conn.message || "Buyer wants to negotiate"}</span>
                  </div>
                  {conn.status === "pending" ? (
                    <button type="button" className="secondary small" onClick={() => handleRespondConnection(conn._id, "accepted")}>
                      Accept
                    </button>
                  ) : (
                    <Link className="secondary small" to={`/negotiate/${encodeURIComponent(conn.roomId)}`}>
                      Chat
                    </Link>
                  )}
                </div>
              ))}
            </>
          )}
        </section>
      </section>
    </main>
  );
}

export function BuyerDashboard() {
  const { session } = useAuth();
  const [crops, setCrops] = useState([]);
  const [bids, setBids] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!session?.user) return undefined;
    const timer = setTimeout(() => {
      if (session.offlineDemo) {
        setCrops(getLocalCrops());
        setBids(getLocalBids());
        setOrders(getLocalOrders());
        return;
      }
      Promise.all([
        apiRequest("/api/marketplace/crops").catch(() => []),
        apiRequest("/api/marketplace/bids").catch(() => []),
        apiRequest("/api/orders").catch(() => []),
      ]).then(([cropList, bidList, orderList]) => {
        setCrops(Array.isArray(cropList) ? cropList : []);
        setBids(Array.isArray(bidList) ? bidList : []);
        setOrders(Array.isArray(orderList) ? orderList : []);
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [session]);

  const fundedEscrow = orders
    .filter((o) => o.status === "escrow_funded" || o.escrowStatus === "funded")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <ShoppingBasket size={16} /> Buyer procurement
          </span>
          <h1>Buyer Dashboard</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="Active marketplace crops" value={crops.length} icon={Search} />
        <Metric label="My bids" value={bids.length} icon={MessageCircle} />
        <Metric label="Escrow funded" value={`Rs ${fundedEscrow.toLocaleString()}`} icon={LockKeyhole} />
        <Metric label="Active orders" value={orders.length} icon={Truck} />
      </section>

      <section className="two-col">
        <PriceDashboard />
        <RoleSocketInbox role="buyer" />
      </section>

      <section className="two-col">
        <section className="activity-panel">
          <h2>Procurement queue</h2>
          {orders.length === 0 ? (
            <div className="empty-state">
              No procurement orders yet. <Link to="/marketplace" style={{ color: "var(--leaf)", fontWeight: 800 }}>Browse crops</Link>
            </div>
          ) : (
            orders.slice(0, 5).map((order) => (
              <Link className="activity-row" key={order._id} to="/escrow">
                <ShoppingBasket size={20} />
                <div>
                  <b>
                    {order.orderNo} — Rs {Number(order.totalAmount || 0).toLocaleString()}
                  </b>
                  <span>Status: {order.status}</span>
                </div>
                <ChevronRight size={18} />
              </Link>
            ))
          )}
        </section>
        <ActivityPanel />
      </section>

      <section className="section-grid compact">
        <FeatureCard icon={ShieldCheck} title="Verified farmers" text="Filter by KYC, trust score, quality grade, and harvest window." />
        <FeatureCard icon={Send} title="Socket negotiation" text="Send connection requests, counter offers, chat, files, and voice notes live." />
        <FeatureCard icon={RouteIcon} title="Delivery control" text="Assign service providers and track escrow milestones." />
      </section>
    </main>
  );
}

export function ProviderDashboard({ role }) {
  const { session } = useAuth();
  const { pushToast } = useNotifications();
  const [orders, setOrders] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [financing, setFinancing] = useState([]);
  const [routeInput, setRouteInput] = useState({ from: "Sanwer", to: "Indore Mandi", stops: "Dewas" });
  const [routeResult, setRouteResult] = useState(null);

  useEffect(() => {
    if (!session?.user) return undefined;
    const timer = setTimeout(() => {
      if (session.offlineDemo) {
        setOrders(getLocalOrders());
        setReceipts(getLocalReceipts());
        setFinancing(getLocalFinancingRequests());
        return;
      }
      Promise.all([
        apiRequest("/api/orders").catch(() => []),
        apiRequest("/api/warehouse/receipts").catch(() => []),
        apiRequest("/api/warehouse/financing-requests").catch(() => []),
      ]).then(([o, r, f]) => {
        setOrders(Array.isArray(o) ? o : []);
        setReceipts(Array.isArray(r) ? r : []);
        setFinancing(Array.isArray(f) ? f : []);
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [session]);

  const optimizeRoute = async (e) => {
    e.preventDefault();
    const stops = routeInput.stops
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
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

  const title =
    role === "warehousePartner"
      ? "Warehouse Partner Dashboard"
      : role === "financePartner"
        ? "Finance Partner Dashboard"
        : "Service Provider Dashboard";

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            {role === "warehousePartner" ? <Warehouse size={16} /> : <Truck size={16} />} Partner workspace
          </span>
          <h1>{title}</h1>
        </div>
        <LiveStatus />
      </div>

      <section className="dashboard-grid">
        <Metric label="Assigned orders" value={orders.length} icon={Truck} />
        <Metric label="Warehouse receipts" value={receipts.length} icon={Warehouse} />
        <Metric label="Financing requests" value={financing.length} icon={LockKeyhole} />
        <Metric label="Trust score" value={`${session?.user?.trustScore || 85}/100`} icon={ShieldCheck} />
      </section>

      <section className="two-col">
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

        <section className="activity-panel">
          <h2>Partner actions</h2>
          <Link className="activity-row" to="/warehouse">
            <Warehouse size={20} />
            <div>
              <b>Manage WRS receipts & financing</b>
              <span>Issue storage receipts or review credit requests</span>
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link className="activity-row" to="/escrow">
            <LockKeyhole size={20} />
            <div>
              <b>Escrow & delivery tracking</b>
              <span>Update transit milestones</span>
            </div>
            <ChevronRight size={18} />
          </Link>
          <div className="activity-row">
            <Bot size={20} />
            <div>
              <b>Fee cap policy</b>
              <span>Platform service fee capped at 2.5%</span>
            </div>
          </div>
          <div className="activity-row">
            <Phone size={20} />
            <div>
              <b>Low-data mode ready</b>
              <span>Works in rural bandwidth environments</span>
            </div>
          </div>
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
  const { role } = useParams();
  const { session } = useAuth();
  const { t } = usePreferences();

  if (!session?.user) return <PrimaryDashboard />;

  const roleMap = {
    farmer: "farmer",
    buyer: "buyer",
    provider: "serviceProvider",
    serviceProvider: "serviceProvider",
    warehouse: "warehousePartner",
    warehousePartner: "warehousePartner",
    finance: "financePartner",
    financePartner: "financePartner",
    admin: "admin",
  };
  const requested = roleMap[role] || session.user.role;
  const allowedRole = session.user.role === "admin" || session.user.role === requested ? requested : session.user.role;

  return <DashboardView role={allowedRole} key={t.app} />;
}

function DashboardView({ role }) {
  if (role === "farmer") return <FarmerDashboard />;
  if (role === "buyer") return <BuyerDashboard />;
  if (role === "admin") return <AdminDashboard />;
  return <ProviderDashboard role={role} />;
}
