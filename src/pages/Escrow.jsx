import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, LockKeyhole, Truck } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import {
  apiRequest,
  downloadTextFile,
  getLocalDisputes,
  getLocalOrders,
  localCreateDispute,
  localUpdateOrderStatus,
} from "../lib/api";
import { getSocket } from "../lib/socket";

const ESCROW_STEPS = [
  { key: "created", label: "Order created" },
  { key: "escrow_funded", label: "Held in escrow" },
  { key: "logistics_assigned", label: "Logistics / Pickup" },
  { key: "delivered", label: "Delivery confirmed" },
  { key: "completed", label: "Farmer paid" },
];

function stepIndexForStatus(status) {
  if (status === "completed") return 5;
  if (status === "delivered" || status === "verified") return 4;
  if (status === "logistics_assigned" || status === "picked_up") return 3;
  if (status === "escrow_funded") return 2;
  return 1;
}

export function Escrow() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { session, socketStatus } = useAuth();
  const { pushToast } = useNotifications();

  const [orders, setOrders] = useState([]);
  const [providers, setProviders] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("orderId") || "");
  const [disputes, setDisputes] = useState([]);
  const [disputeReason, setDisputeReason] = useState("");
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [logisticsForm, setLogisticsForm] = useState({ provider: "", dropLocation: "Buyer processing unit", fee: 2500 });

  const loadData = useCallback(async () => {
    if (!session?.user || session.offlineDemo) {
      const localOrd = getLocalOrders();
      setOrders(localOrd);
      setDisputes(getLocalDisputes());
      setSelectedId((prev) => prev || localOrd[0]?._id || "");
      return;
    }

    try {
      const [ordList, dispList, provList] = await Promise.all([
        apiRequest("/api/orders").catch(() => []),
        apiRequest("/api/disputes").catch(() => []),
        apiRequest("/api/service-providers").catch(() => []),
      ]);
      const list = Array.isArray(ordList) ? ordList : [];
      setOrders(list);
      setDisputes(Array.isArray(dispList) ? dispList : []);
      setProviders(Array.isArray(provList) ? provList : []);
      setSelectedId((prev) => {
        if (prev && list.some((o) => o._id === prev)) return prev;
        return list[0]?._id || "";
      });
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

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !session?.user || session?.offlineDemo) return undefined;
    const onOrderEvent = () => {
      loadData();
    };
    socket.on("order:created", onOrderEvent);
    socket.on("order:updated", onOrderEvent);
    return () => {
      socket.off("order:created", onOrderEvent);
      socket.off("order:updated", onOrderEvent);
    };
  }, [session?.user, session?.offlineDemo, socketStatus, loadData]);

  const activeOrder = orders.find((o) => o._id === selectedId) || orders[0];
  const currentStep = activeOrder ? stepIndexForStatus(activeOrder.status) : 0;
  const role = session?.user?.role;

  const handleSelectOrder = (id) => {
    setSelectedId(id);
    if (id) setSearchParams({ orderId: id }, { replace: true });
  };

  const fundEscrow = async () => {
    if (!activeOrder) return;
    try {
      if (session?.offlineDemo) {
        localUpdateOrderStatus(activeOrder._id, "escrow_funded", "Buyer deposit held in escrow");
      } else {
        await apiRequest(`/api/marketplace/orders/${activeOrder._id}/escrow/fund`, { method: "POST" });
      }
      pushToast({ type: "success", title: "Escrow funded", body: `Order ${activeOrder.orderNo} is now protected.` });
      loadData();
    } catch (err) {
      pushToast({ type: "error", title: "Fund failed", body: err.message });
    }
  };

  const assignLogistics = async (e) => {
    e.preventDefault();
    if (!activeOrder) return;
    try {
      if (session?.offlineDemo) {
        localUpdateOrderStatus(activeOrder._id, "logistics_assigned", "Logistics scheduled for pickup");
      } else {
        await apiRequest(`/api/marketplace/orders/${activeOrder._id}/logistics`, {
          method: "POST",
          body: JSON.stringify({
            provider: logisticsForm.provider || undefined,
            to: logisticsForm.dropLocation,
            fee: Number(logisticsForm.fee || 0),
          }),
        });
      }
      pushToast({ type: "success", title: "Logistics assigned", body: `Order ${activeOrder.orderNo} is scheduled for pickup.` });
      loadData();
    } catch (err) {
      pushToast({ type: "error", title: "Logistics failed", body: err.message });
    }
  };

  const updateTrackingStatus = async (status, label) => {
    if (!activeOrder) return;
    try {
      if (session?.offlineDemo) {
        localUpdateOrderStatus(activeOrder._id, status, label);
      } else {
        await apiRequest(`/api/orders/${activeOrder._id}/tracking`, {
          method: "POST",
          body: JSON.stringify({ status, label, location: activeOrder.delivery?.dropAddress || "Destination" }),
        });
      }
      pushToast({ type: "success", title: "Order updated", body: `Status changed to ${status}.` });
      loadData();
    } catch (err) {
      pushToast({ type: "error", title: "Tracking update failed", body: err.message });
    }
  };

  const releaseEscrow = async () => {
    if (!activeOrder) return;
    try {
      if (session?.offlineDemo) {
        localUpdateOrderStatus(activeOrder._id, "completed", "Escrow released to farmer");
      } else {
        await apiRequest(`/api/marketplace/orders/${activeOrder._id}/escrow/release`, { method: "POST" });
      }
      pushToast({ type: "success", title: "Order completed!", body: `Escrow released for ${activeOrder.orderNo}.` });
      loadData();
    } catch (err) {
      pushToast({ type: "error", title: "Release failed", body: err.message });
    }
  };

  const downloadInvoice = async () => {
    if (!activeOrder) return;
    try {
      let inv;
      if (session?.offlineDemo) {
        inv = {
          invoiceNo: `INV-${activeOrder.orderNo}`,
          orderNo: activeOrder.orderNo,
          buyer: activeOrder.buyer?.name || "Buyer",
          farmer: activeOrder.farmer?.name || "Farmer",
          commodity: activeOrder.cropListing?.commodity || "Crop",
          quantityQuintal: activeOrder.quantityQuintal,
          pricePerQuintal: activeOrder.pricePerQuintal,
          totalAmount: activeOrder.totalAmount,
          escrowStatus: activeOrder.escrowStatus || activeOrder.status,
          generatedAt: new Date().toISOString(),
        };
      } else {
        inv = await apiRequest(`/api/orders/${activeOrder._id}/invoice`);
      }
      downloadTextFile(
        `${inv.invoiceNo}.txt`,
        [
          "AgriConnect Escrow Invoice",
          `Invoice No: ${inv.invoiceNo}`,
          `Order No: ${inv.orderNo}`,
          `Buyer: ${inv.buyer || "-"}`,
          `Farmer: ${inv.farmer || "-"}`,
          `Commodity: ${inv.commodity || "-"}`,
          `Quantity: ${inv.quantityQuintal} quintals @ Rs ${inv.pricePerQuintal}/q`,
          `Total Amount: Rs ${inv.totalAmount}`,
          `Escrow Status: ${inv.escrowStatus}`,
          `Generated: ${inv.generatedAt}`,
        ].join("\n")
      );
    } catch (err) {
      pushToast({ type: "error", title: "Invoice error", body: err.message });
    }
  };

  const submitDispute = async (e) => {
    e.preventDefault();
    if (!activeOrder || !disputeReason.trim()) return;
    try {
      if (session?.offlineDemo) {
        localCreateDispute({ order: activeOrder._id, orderNo: activeOrder.orderNo, reason: disputeReason.trim() });
      } else {
        await apiRequest("/api/disputes", {
          method: "POST",
          body: JSON.stringify({ order: activeOrder._id, reason: disputeReason.trim() }),
        });
      }
      setDisputeReason("");
      setShowDisputeForm(false);
      pushToast({ type: "info", title: "Dispute raised", body: `Dispute logged for ${activeOrder.orderNo}.` });
      loadData();
    } catch (err) {
      pushToast({ type: "error", title: "Dispute error", body: err.message });
    }
  };

  const canAssignLogistics =
    activeOrder &&
    activeOrder.status === "escrow_funded" &&
    (["buyer", "farmer", "admin"].includes(role) || session?.offlineDemo);

  const canReleaseDirectly =
    activeOrder &&
    ((role === "buyer" && ["escrow_funded", "logistics_assigned", "picked_up", "delivered", "verified"].includes(activeOrder.status)) ||
      (role === "farmer" && ["delivered", "verified"].includes(activeOrder.status)) ||
      (role === "admin" && !["created", "completed", "cancelled"].includes(activeOrder.status)) ||
      (session?.offlineDemo && !["created", "completed", "cancelled"].includes(activeOrder.status)));

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <LockKeyhole size={16} /> Order & escrow tracking
          </span>
          <h1>Payment & delivery protection</h1>
        </div>
        {orders.length > 0 && (
          <select className="select-input" value={activeOrder?._id || ""} onChange={(e) => handleSelectOrder(e.target.value)} aria-label="Select order">
            {orders.map((ord) => (
              <option key={ord._id} value={ord._id}>
                {ord.orderNo} — Rs {Number(ord.totalAmount || 0).toLocaleString()} ({ord.status})
              </option>
            ))}
          </select>
        )}
      </div>

      <section className="escrow-flow">
        {ESCROW_STEPS.map((step, index) => (
          <div className="escrow-step" key={step.key}>
            <span>{index + 1}</span>
            <b>{step.label}</b>
            <small>{index < currentStep ? "Completed" : "Pending"}</small>
          </div>
        ))}
      </section>

      <section className="two-col">
        <section className="activity-panel">
          <h2>Order timeline</h2>
          {!activeOrder ? (
            <div className="empty-state">No orders available yet. Accept a bid in Negotiation to create an escrow order.</div>
          ) : (
            (activeOrder.delivery?.trackingEvents || []).length === 0 ? (
              <div className="empty-state">Order {activeOrder.orderNo} is in state: {activeOrder.status}</div>
            ) : (
              activeOrder.delivery.trackingEvents.map((ev, idx) => (
                <div className="activity-row" key={`${ev.label}-${idx}`}>
                  <CheckCircle2 size={20} />
                  <div>
                    <b>{ev.label}</b>
                    <span>{ev.location || "Platform"} — {ev.at ? new Date(ev.at).toLocaleString() : ""}</span>
                  </div>
                </div>
              ))
            )
          )}
        </section>

        <section className="chart-panel">
          <h2>Order actions & invoice</h2>
          {activeOrder ? (
            <>
              <div className="receipt">
                <div>
                  <span>
                    Order {activeOrder.orderNo} · Status: <b>{activeOrder.status}</b>
                  </span>
                  <div><b>Rs {Number(activeOrder.totalAmount || 0).toLocaleString()}</b></div>
                </div>
                <button type="button" className="secondary small" onClick={downloadInvoice}>
                  <Download size={16} /> Receipt
                </button>
              </div>

              {activeOrder.status === "completed" && (
                <div className="form-success" style={{ marginTop: 14 }}>
                  Order completed! Delivery confirmed and escrow payment released to the farmer.
                </div>
              )}

              <div className="card-actions" style={{ marginTop: 14 }}>
                {(role === "buyer" || role === "admin" || session?.offlineDemo) && activeOrder.status === "created" && (
                  <button type="button" className="primary small" onClick={fundEscrow}>
                    1. Fund escrow
                  </button>
                )}

                {role === "farmer" && activeOrder.status === "created" && (
                  <span className="empty-state">Waiting for buyer to deposit funds into escrow.</span>
                )}

                {(role === "farmer" || role === "serviceProvider" || role === "admin") && activeOrder.status === "logistics_assigned" && (
                  <button
                    type="button"
                    className="secondary small"
                    onClick={() => updateTrackingStatus("picked_up", "Crop picked up from farm")}
                  >
                    <Truck size={15} /> Mark picked up
                  </button>
                )}

                {(role === "buyer" || role === "serviceProvider" || role === "admin") &&
                  ["escrow_funded", "logistics_assigned", "picked_up"].includes(activeOrder.status) && (
                    <button
                      type="button"
                      className="secondary small"
                      onClick={() => updateTrackingStatus("delivered", "Delivery confirmed at destination")}
                    >
                      Confirm delivery
                    </button>
                  )}

                {canReleaseDirectly && (
                  <button type="button" className="primary small" onClick={releaseEscrow}>
                    {role === "farmer" ? "Release payment & complete" : "Confirm delivery & complete order"}
                  </button>
                )}

                {role === "farmer" && ["escrow_funded", "logistics_assigned", "picked_up"].includes(activeOrder.status) && (
                  <span className="empty-state">
                    Escrow is funded. Once delivery is confirmed by buyer/logistics, payment can be released.
                  </span>
                )}

                {activeOrder.status !== "completed" && activeOrder.status !== "cancelled" && (
                  <button type="button" className="secondary small" onClick={() => setShowDisputeForm((s) => !s)}>
                    <AlertCircle size={15} /> Raise dispute
                  </button>
                )}
              </div>

              {canAssignLogistics && (
                <form className="auth-form-grid" onSubmit={assignLogistics} style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
                  <b>2. Assign logistics / schedule pickup</b>
                  <select
                    className="select-input"
                    value={logisticsForm.provider}
                    onChange={(e) => setLogisticsForm((f) => ({ ...f, provider: e.target.value }))}
                  >
                    <option value="">Direct / Self-arranged pickup</option>
                    {providers.map((p) => (
                      <option key={p._id} value={p.user?._id || ""}>
                        {p.user?.name || "Verified Provider"} ({p.serviceFeePercent}% fee)
                      </option>
                    ))}
                  </select>
                  <input
                    className="filter-input"
                    placeholder="Drop / delivery address"
                    value={logisticsForm.dropLocation}
                    onChange={(e) => setLogisticsForm((f) => ({ ...f, dropLocation: e.target.value }))}
                  />
                  <button type="submit" className="secondary small">
                    <Truck size={15} /> Schedule pickup
                  </button>
                </form>
              )}

              {showDisputeForm && (
                <form className="auth-form-grid" onSubmit={submitDispute} style={{ marginTop: 14 }}>
                  <input
                    required
                    className="filter-input"
                    placeholder="Describe quality, quantity, or delivery issue..."
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                  />
                  <button type="submit" className="primary small">
                    Submit dispute
                  </button>
                </form>
              )}

              {disputes.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <h3>Open disputes ({disputes.length})</h3>
                  {disputes.slice(0, 3).map((d) => (
                    <div className="socket-event" key={d._id} style={{ marginTop: 8 }}>
                      <b>{d.order?.orderNo || "Order"} — {d.status}</b>
                      <span>{d.reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">Select or create an order to view escrow details.</div>
          )}
        </section>
      </section>
    </main>
  );
}
