import { useCallback, useEffect, useState } from "react";
import { Building2, CircleDollarSign, Headphones, ShieldCheck, Users } from "lucide-react";
import { Metric } from "../components/Common";
import { useNotifications } from "../context/NotificationContext";
import { apiRequest } from "../lib/api";

export function AdminDashboard() {
  const { pushToast } = useNotifications();
  const [analytics, setAnalytics] = useState({
    totalFarmers: 0,
    activeBuyers: 0,
    tradeVolume: 0,
    openDisputes: 0,
    fraudFlags: 0,
    escrowHeld: 0,
  });
  const [users, setUsers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [providers, setProviders] = useState([]);
  const [crops, setCrops] = useState([]);
  const [feeCap, setFeeCap] = useState(2.5);

  const loadAdminData = useCallback(async () => {
    const [an, usr, disp, prov, cropList] = await Promise.all([
      apiRequest("/api/admin/analytics").catch(() => null),
      apiRequest("/api/admin/users").catch(() => []),
      apiRequest("/api/disputes").catch(() => []),
      apiRequest("/api/service-providers").catch(() => []),
      apiRequest("/api/marketplace/crops").catch(() => []),
    ]);
    if (an) setAnalytics(an);
    if (Array.isArray(usr)) setUsers(usr);
    if (Array.isArray(disp)) setDisputes(disp);
    if (Array.isArray(prov)) setProviders(prov);
    if (Array.isArray(cropList)) setCrops(cropList);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAdminData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAdminData]);

  const verifyUserKyc = async (userId, status) => {
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ kyc: { status } }),
      });
      pushToast({ type: "success", title: "KYC updated", body: `User KYC set to ${status}.` });
      loadAdminData();
    } catch (err) {
      pushToast({ type: "error", title: "Update failed", body: err.message });
    }
  };

  const resolveDispute = async (disputeId) => {
    try {
      await apiRequest(`/api/admin/disputes/${disputeId}/resolve`, {
        method: "POST",
        body: JSON.stringify({ resolution: "Verified by admin mediation" }),
      });
      pushToast({ type: "success", title: "Dispute resolved" });
      loadAdminData();
    } catch (err) {
      pushToast({ type: "error", title: "Resolve failed", body: err.message });
    }
  };

  const updateFeeCap = async () => {
    try {
      await apiRequest("/api/service-providers/fee-cap", {
        method: "PATCH",
        body: JSON.stringify({ serviceFeePercent: Number(feeCap) }),
      });
      pushToast({ type: "success", title: "Fee cap updated", body: `Service fee capped at ${feeCap}%` });
      loadAdminData();
    } catch (err) {
      pushToast({ type: "error", title: "Fee cap failed", body: err.message });
    }
  };

  const runFraudScan = async (listingId) => {
    try {
      const res = await apiRequest(`/api/smart/fraud-scan/${listingId}`, { method: "POST" });
      pushToast({ type: "info", title: "Fraud scan complete", body: `${res.flags?.length || 0} flags detected.` });
      loadAdminData();
    } catch (err) {
      pushToast({ type: "error", title: "Fraud scan failed", body: err.message });
    }
  };

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={16} /> Admin panel
          </span>
          <h1>Fraud, dispute, and trade monitoring</h1>
        </div>
      </div>

      <section className="dashboard-grid">
        <Metric label="Total farmers" value={analytics.totalFarmers} icon={Users} />
        <Metric label="Active buyers" value={analytics.activeBuyers} icon={Building2} />
        <Metric label="Trade volume" value={`Rs ${Number(analytics.tradeVolume || 0).toLocaleString()}`} icon={CircleDollarSign} />
        <Metric label="Open disputes" value={analytics.openDisputes} icon={Headphones} />
      </section>

      <section className="two-col">
        <section className="chart-panel">
          <h2>Users & KYC queue ({users.length})</h2>
          {users.length === 0 ? (
            <div className="empty-state">No users loaded.</div>
          ) : (
            users.slice(0, 6).map((u) => (
              <div className="activity-row" key={u._id} style={{ marginTop: 10 }}>
                <div>
                  <b>{u.name} ({u.role})</b>
                  <span>KYC: {u.kyc?.status || "pending"} | Trust: {u.trustScore}</span>
                </div>
                <button type="button" className="primary small" onClick={() => verifyUserKyc(u._id, "verified")}>
                  Verify
                </button>
              </div>
            ))
          )}
        </section>

        <section className="activity-panel">
          <h2>Controls & service fee cap</h2>
          <div className="auth-form-grid">
            <label>
              Service fee cap (max 2.5%)
              <input
                type="number"
                step="0.1"
                max="2.5"
                min="0"
                className="filter-input"
                value={feeCap}
                onChange={(e) => setFeeCap(e.target.value)}
              />
            </label>
            <button type="button" className="primary small" onClick={updateFeeCap}>
              Apply fee cap
            </button>
          </div>
          <div className="socket-event">
            <b>Fraud flags detected: {analytics.fraudFlags}</b>
            <span>Verified providers: {providers.length}</span>
          </div>
          {crops.slice(0, 3).map((c) => (
            <div className="activity-row" key={c._id}>
              <div>
                <b>{c.commodity} — Rs {c.expectedPrice}/q</b>
                <span>Moisture: {c.moisturePercent}%</span>
              </div>
              <button type="button" className="secondary small" onClick={() => runFraudScan(c._id)}>
                Scan
              </button>
            </div>
          ))}
        </section>
      </section>

      <section className="activity-panel">
        <h2>Dispute resolution queue ({disputes.length})</h2>
        {disputes.length === 0 ? (
          <div className="empty-state">No disputes in queue.</div>
        ) : (
          disputes.map((d) => (
            <div className="activity-row" key={d._id}>
              <div>
                <b>{d.order?.orderNo || "Order"} — {d.status}</b>
                <span>{d.reason}</span>
              </div>
              {d.status !== "resolved" && (
                <button type="button" className="primary small" onClick={() => resolveDispute(d._id)}>
                  Resolve
                </button>
              )}
            </div>
          ))
        )}
      </section>
    </main>
  );
}
