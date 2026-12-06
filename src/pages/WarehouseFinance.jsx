import { useCallback, useEffect, useState } from "react";
import { Download, PlusCircle, Warehouse } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Metric } from "../components/Common";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import {
  apiRequest,
  downloadTextFile,
  getLocalFinancingRequests,
  getLocalReceipts,
  localCreateFinancingRequest,
  localCreateReceipt,
} from "../lib/api";

const DEFAULT_PREDICTION = [
  { day: "Day 1", predictedModalPrice: 4680 },
  { day: "Day 2", predictedModalPrice: 4710 },
  { day: "Day 3", predictedModalPrice: 4755 },
  { day: "Day 4", predictedModalPrice: 4790 },
  { day: "Day 5", predictedModalPrice: 4845 },
  { day: "Day 6", predictedModalPrice: 4890 },
  { day: "Day 7", predictedModalPrice: 4920 },
];

export function WarehouseFinance() {
  const { session } = useAuth();
  const { pushToast } = useNotifications();

  const [receipts, setReceipts] = useState([]);
  const [financingRequests, setFinancingRequests] = useState([]);
  const [prediction, setPrediction] = useState(DEFAULT_PREDICTION);
  const [commodity, setCommodity] = useState("Soybean");
  const [calcForm, setCalcForm] = useState({ currentPrice: 4680, expectedPrice: 4950, quantityQuintal: 72, storageCost: 4200 });
  const [calcResult, setCalcResult] = useState(null);
  const [receiptForm, setReceiptForm] = useState({ commodity: "Soybean", quantityQuintal: 50, grade: "A", marketValue: 235000, storageCharges: 3500 });
  const [loanForm, setLoanForm] = useState({ receipt: "", requestedAmount: 120000, notes: "Seasonal working capital" });

  const loadWrs = useCallback(async () => {
    if (!session?.user || session.offlineDemo) {
      const localRecs = getLocalReceipts();
      setReceipts(localRecs);
      setFinancingRequests(getLocalFinancingRequests());
      setLoanForm((f) => ({ ...f, receipt: f.receipt || localRecs[0]?._id || "" }));
      return;
    }

    try {
      const [recList, finList, pred] = await Promise.all([
        apiRequest("/api/warehouse/receipts").catch(() => []),
        apiRequest("/api/warehouse/financing-requests").catch(() => []),
        apiRequest(`/api/smart/price-prediction?commodity=${encodeURIComponent(commodity)}`).catch(() => []),
      ]);
      const recs = Array.isArray(recList) ? recList : [];
      setReceipts(recs);
      setFinancingRequests(Array.isArray(finList) ? finList : []);
      if (recs[0]?._id) setLoanForm((f) => ({ ...f, receipt: f.receipt || recs[0]._id }));
      if (Array.isArray(pred) && pred.length) {
        setPrediction(pred.map((p) => ({ day: `Day ${p.day}`, predictedModalPrice: p.predictedModalPrice })));
      }
    } catch {
      // Handled per endpoint
    }
  }, [commodity, session]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadWrs();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadWrs]);

  const runCalculator = async (e) => {
    e.preventDefault();
    const localGain =
      (Number(calcForm.expectedPrice) - Number(calcForm.currentPrice)) * Number(calcForm.quantityQuintal) -
      Number(calcForm.storageCost);

    if (!session?.user || session.offlineDemo) {
      setCalcResult({ ...calcForm, premiumGain: localGain, profitable: localGain > 0 });
      return;
    }
    try {
      const res = await apiRequest("/api/warehouse/deferred-selling-calculator", {
        method: "POST",
        body: JSON.stringify(calcForm),
      });
      setCalcResult(res);
    } catch (err) {
      pushToast({ type: "error", title: "Calculator error", body: err.message });
    }
  };

  const createReceipt = async (e) => {
    e.preventDefault();
    try {
      if (session?.offlineDemo) {
        localCreateReceipt(receiptForm);
      } else {
        await apiRequest("/api/warehouse/receipts", { method: "POST", body: JSON.stringify(receiptForm) });
      }
      pushToast({ type: "success", title: "Receipt issued", body: `${receiptForm.commodity} warehouse receipt saved.` });
      loadWrs();
    } catch (err) {
      pushToast({ type: "error", title: "Issue failed", body: err.message });
    }
  };

  const requestFinancing = async (e) => {
    e.preventDefault();
    if (!loanForm.receipt) {
      pushToast({ type: "error", title: "Select a receipt first" });
      return;
    }
    try {
      if (session?.offlineDemo) {
        localCreateFinancingRequest(loanForm);
      } else {
        await apiRequest("/api/warehouse/financing-requests", { method: "POST", body: JSON.stringify(loanForm) });
      }
      pushToast({ type: "success", title: "Financing request submitted" });
      loadWrs();
    } catch (err) {
      pushToast({ type: "error", title: "Request failed", body: err.message });
    }
  };

  const activeReceipt = receipts.find((r) => r._id === loanForm.receipt) || receipts[0];

  const downloadReceipt = () => {
    if (!activeReceipt) return;
    const text = [
      "AgriConnect Digital Warehouse Receipt",
      `Receipt No: ${activeReceipt.receiptNo || activeReceipt._id}`,
      `Commodity: ${activeReceipt.commodity} (Grade ${activeReceipt.grade || "A"})`,
      `Quantity: ${activeReceipt.quantityQuintal} quintals`,
      `Market Value: Rs ${activeReceipt.marketValue}`,
      `Eligible Credit (70%): Rs ${activeReceipt.financingEligibility?.maxAmount || 0}`,
      `Status: ${activeReceipt.financingEligibility?.status || "eligible"}`,
    ].join("\n");
    downloadTextFile(`${activeReceipt.receiptNo || "warehouse-receipt"}.txt`, text);
  };

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <Warehouse size={16} /> Warehouse receipt financing
          </span>
          <h1>WRS Dashboard</h1>
        </div>
        <select className="select-input" value={commodity} onChange={(e) => setCommodity(e.target.value)} aria-label="Forecast commodity">
          <option value="Soybean">Soybean Forecast</option>
          <option value="Wheat">Wheat Forecast</option>
        </select>
      </div>

      <section className="two-col">
        <section className="chart-panel">
          <h2>7-day price forecast ({commodity})</h2>
          <ResponsiveContainer width="100%" height={270}>
            <AreaChart data={prediction}>
              <defs>
                <linearGradient id="gain" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#83b735" stopOpacity={0.7} />
                  <stop offset="95%" stopColor="#83b735" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Area dataKey="predictedModalPrice" stroke="#3f8f36" fill="url(#gain)" />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section className="activity-panel">
          <h2>Digital receipt summary</h2>
          {activeReceipt ? (
            <>
              <Metric label="Stored crop" value={`${activeReceipt.quantityQuintal} q ${activeReceipt.commodity}`} />
              <Metric label="Finance eligibility" value={`Rs ${(activeReceipt.financingEligibility?.maxAmount || 0).toLocaleString()}`} />
              <Metric label="Receipt status" value={`${activeReceipt.receiptNo} (${activeReceipt.financingEligibility?.status || "eligible"})`} />
              <button type="button" className="primary full" onClick={downloadReceipt}>
                <Download size={18} /> Download receipt
              </button>
            </>
          ) : (
            <div className="empty-state">No warehouse receipts found yet.</div>
          )}
        </section>
      </section>

      <section className="two-col">
        <section className="chart-panel">
          <h2>Deferred selling calculator</h2>
          <form className="auth-form-grid" onSubmit={runCalculator}>
            <div className="form-row">
              <label>
                Current price (Rs/q)
                <input className="filter-input" type="number" value={calcForm.currentPrice} onChange={(e) => setCalcForm((c) => ({ ...c, currentPrice: Number(e.target.value) }))} />
              </label>
              <label>
                Expected future price (Rs/q)
                <input className="filter-input" type="number" value={calcForm.expectedPrice} onChange={(e) => setCalcForm((c) => ({ ...c, expectedPrice: Number(e.target.value) }))} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Quantity (quintal)
                <input className="filter-input" type="number" value={calcForm.quantityQuintal} onChange={(e) => setCalcForm((c) => ({ ...c, quantityQuintal: Number(e.target.value) }))} />
              </label>
              <label>
                Storage cost (Rs)
                <input className="filter-input" type="number" value={calcForm.storageCost} onChange={(e) => setCalcForm((c) => ({ ...c, storageCost: Number(e.target.value) }))} />
              </label>
            </div>
            <button type="submit" className="primary">
              Calculate deferred gain
            </button>
          </form>
          {calcResult && (
            <div className={calcResult.profitable ? "form-success" : "form-error"} style={{ marginTop: 12 }}>
              Estimated net gain: Rs {Number(calcResult.premiumGain).toLocaleString()} ({calcResult.profitable ? "Profitable to hold" : "Sell immediately"})
            </div>
          )}
        </section>

        <section className="activity-panel">
          <h2>Request WRS financing</h2>
          <form className="auth-form-grid" onSubmit={requestFinancing}>
            <select className="select-input" value={loanForm.receipt} onChange={(e) => setLoanForm((f) => ({ ...f, receipt: e.target.value }))}>
              <option value="">Select warehouse receipt</option>
              {receipts.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.receiptNo} — {r.commodity} ({r.quantityQuintal} q)
                </option>
              ))}
            </select>
            <input
              className="filter-input"
              type="number"
              min="1000"
              value={loanForm.requestedAmount}
              onChange={(e) => setLoanForm((f) => ({ ...f, requestedAmount: Number(e.target.value) }))}
              placeholder="Requested loan amount (Rs)"
            />
            <button type="submit" className="primary">
              Submit financing request
            </button>
          </form>

          {(session?.user?.role === "warehousePartner" || session?.user?.role === "financePartner" || session?.user?.role === "admin" || session?.offlineDemo) && (
            <form className="auth-form-grid" onSubmit={createReceipt} style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <b>
                <PlusCircle size={15} style={{ display: "inline", marginRight: 6 }} />
                Issue new warehouse receipt
              </b>
              <div className="form-row">
                <input className="filter-input" value={receiptForm.commodity} onChange={(e) => setReceiptForm((r) => ({ ...r, commodity: e.target.value }))} placeholder="Commodity" />
                <input className="filter-input" type="number" value={receiptForm.quantityQuintal} onChange={(e) => setReceiptForm((r) => ({ ...r, quantityQuintal: Number(e.target.value) }))} placeholder="Quintals" />
              </div>
              <input className="filter-input" type="number" value={receiptForm.marketValue} onChange={(e) => setReceiptForm((r) => ({ ...r, marketValue: Number(e.target.value) }))} placeholder="Market Value (Rs)" />
              <button type="submit" className="secondary">
                Create WRS receipt
              </button>
            </form>
          )}

          {financingRequests.slice(0, 3).map((req) => (
            <div className="socket-event" key={req._id}>
              <b>Rs {Number(req.requestedAmount).toLocaleString()} ({req.status})</b>
              <span>Receipt: {req.receipt?.receiptNo || req.receipt}</span>
            </div>
          ))}
        </section>
      </section>
    </main>
  );
}
