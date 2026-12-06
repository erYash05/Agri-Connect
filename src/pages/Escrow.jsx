import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, LockKeyhole } from "lucide-react";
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

const ESCROW_STEPS = [
  { key: "created", label: "Order created" },
  { key: "escrow_funded", label: "Held in escrow" },
  { key: "logistics_assigned", label: "Logistics assigned" },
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
  const { session } = useAuth();
  const { pushToast } = useNotifications();

  const [orders, setOrders] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [disputes, setDisputes] = useState([]);
  const [disputeReason, setDisputeReason] = useState("");
  const [showDisputeForm, setShowDisputeForm] = useState(false);

  const loadData = useCallback(async () => {
    if (!session?.user || session.offlineDemo) {
      const localOrd = getLocalOrders();
      setOrders(localOrd);
      setDisputes(getLocalDisputes());
      setSelectedId((prev) => prev || localOrd[0]?._id || "");
      return;
    }

    try {
      const [ordList, dispList] = await Promise.all([
        apiRequest("/api/orders").catch(() => []),
        apiRequest("/api/disputes").catch(() => []),
      ]);
      const list = Array.isArray(ordList) ? ordList : [];
      setOrders(list);
      setDisputes(Array.isArray(dispList) ? dispList : []);
      setSelectedId((prev) => prev || list[0]?._id || "");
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

  const activeOrder = orders.find((o) => o._id === selectedId) || orders[0];
  const currentStep = activeOrder ? stepIndexForStatus(activeOrder.status) : 0;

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

  const releaseEscrow = async () => {
    if (!activeOrder) return;
    try {
      if (session?.offlineDemo) {
        localUpdateOrderStatus(activeOrder._id, "completed", "Escrow released to farmer");
      } else {
        await apiRequest(`/api/marketplace/orders/${activeOrder._id}/escrow/release`, { method: "POST" });
      }
      pushToast({ type: "success", title: "Escrow released", body: `Payment released for ${activeOrder.orderNo}.` });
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

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <LockKeyhole size={16} /> Escrow tracking
          </span>
          <h1>Payment protection</h1>
        </div>
        {orders.length > 0 && (
          <select className="select-input" value={activeOrder?._id || ""} onChange={(e) => setSelectedId(e.target.value)} aria-label="Select order">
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
            (activeOrder.delivery?.trackingEvents || []).map((ev, idx) => (
              <div className="activity-row" key={`${ev.label}-${idx}`}>
                <CheckCircle2 size={20} />
                <div>
                  <b>{ev.label}</b>
                  <span>{ev.location || "Platform"} — {ev.at ? new Date(ev.at).toLocaleString() : ""}</span>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="chart-panel">
          <h2>Escrow actions & invoice</h2>
          {activeOrder ? (
            <>
              <div className="receipt">
                <div>
                  <span>Order {activeOrder.orderNo}</span>
                  <div><b>Rs {Number(activeOrder.totalAmount || 0).toLocaleString()}</b></div>
                </div>
                <button type="button" className="secondary small" onClick={downloadInvoice}>
                  <Download size={16} /> Receipt
                </button>
              </div>

              <div className="card-actions" style={{ marginTop: 14 }}>
                {(session?.user?.role === "buyer" || session?.offlineDemo) && activeOrder.status === "created" && (
                  <button type="button" className="primary small" onClick={fundEscrow}>
                    Fund escrow
                  </button>
                )}
                {activeOrder.status !== "completed" && activeOrder.status !== "cancelled" && (
                  <button type="button" className="primary small" onClick={releaseEscrow}>
                    Confirm delivery & release
                  </button>
                )}
                <button type="button" className="secondary small" onClick={() => setShowDisputeForm((s) => !s)}>
                  <AlertCircle size={15} /> Raise dispute
                </button>
              </div>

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
