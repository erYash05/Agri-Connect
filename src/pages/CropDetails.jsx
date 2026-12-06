import { useEffect, useState } from "react";
import { ChevronRight, FileAudio, FileImage, ShieldCheck, UploadCloud } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Metric } from "../components/Common";
import { normalizeCrop } from "../lib/marketHelpers";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { usePreferences } from "../context/PreferencesContext";
import { apiRequest, DEFAULT_CROP_IMAGE, getLocalCrops, localCreateConnection } from "../lib/api";
import { getSocket } from "../lib/socket";

export function CropDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { pushToast } = useNotifications();
  const { lowData, t } = usePreferences();

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("Interested in purchasing this lot via escrow.");
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("images");

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError("");
      if (session?.offlineDemo || String(id).startsWith("demo-") || String(id).startsWith("local-")) {
        const local = getLocalCrops().find((item) => (item._id || item.id) === id);
        if (mounted) {
          if (local) setCrop(normalizeCrop(local));
          else setError("Crop listing not found.");
          setLoading(false);
        }
        return;
      }

      try {
        const data = await apiRequest(`/api/marketplace/crops/${id}`);
        if (mounted) setCrop(normalizeCrop(data));
      } catch (err) {
        const local = getLocalCrops().find((item) => (item._id || item.id) === id);
        if (mounted) {
          if (local) setCrop(normalizeCrop(local));
          else setError(err.message || "Could not load crop details.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [id, session?.offlineDemo]);

  const sendPurchaseRequest = async () => {
    if (!crop) return;
    if (!session?.user) {
      pushToast({ type: "info", title: "Sign in required", body: "Please sign in as a buyer to send a purchase request." });
      navigate("/signin");
      return;
    }

    setSubmitting(true);
    try {
      let roomId = `crop:${crop.id}:buyer:${session.user._id}`;
      if (session.offlineDemo) {
        const req = localCreateConnection(crop, message);
        roomId = req.roomId;
      } else if (session.user.role === "buyer") {
        const req = await apiRequest("/api/marketplace/connections", {
          method: "POST",
          body: JSON.stringify({ cropListing: crop.id, message }),
        });
        roomId = req.roomId || roomId;
        getSocket()?.emit("buyer:connectionRequest", {
          farmerId: crop.farmerId,
          cropListingId: crop.id,
          message,
        });
      }
      pushToast({ type: "success", title: "Request sent", body: "Opening live negotiation room." });
      navigate(`/negotiate/${encodeURIComponent(roomId)}?cropId=${encodeURIComponent(crop.id)}&farmerId=${encodeURIComponent(crop.farmerId || "")}`);
    } catch (err) {
      pushToast({ type: "error", title: "Request failed", body: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="page">
        <div className="empty-state">Loading crop listing...</div>
      </main>
    );
  }

  if (error || !crop) {
    return (
      <main className="page">
        <div className="form-error">{error || "Crop listing not found."}</div>
      </main>
    );
  }

  return (
    <main className="page details-page">
      {!lowData && (
        <img
          className="details-image"
          src={crop.image || DEFAULT_CROP_IMAGE}
          alt={crop.crop}
          onError={(e) => {
            e.currentTarget.src = DEFAULT_CROP_IMAGE;
          }}
        />
      )}
      <section className="details-panel">
        <span className="eyebrow">
          <ShieldCheck size={16} /> Verified farmer listing
        </span>
        <h1>{crop.crop}</h1>
        <p>
          {crop.farmer} from {crop.location} has listed {crop.quantity} with expected price Rs {crop.price}/quintal.
        </p>
        <div className="metric-grid">
          <Metric label="Quality grade" value={crop.grade} />
          <Metric label="Moisture" value={crop.moisture} />
          <Metric label="Trust score" value={crop.trust} />
          <Metric label="Available" value={crop.availability} />
        </div>

        <div className="upload-strip">
          <button type="button" className={activeTab === "images" ? "primary small" : "secondary small"} onClick={() => setActiveTab("images")}>
            <FileImage size={16} /> Images ({crop.media?.length || 1})
          </button>
          <button type="button" className={activeTab === "voice" ? "primary small" : "secondary small"} onClick={() => setActiveTab("voice")}>
            <FileAudio size={16} /> Voice note
          </button>
          <button type="button" className={activeTab === "report" ? "primary small" : "secondary small"} onClick={() => setActiveTab("report")}>
            <UploadCloud size={16} /> Quality report
          </button>
        </div>

        <div className="empty-state" style={{ marginBottom: 16 }}>
          {activeTab === "images" && <span>Primary lot photo verified for {crop.crop} in {crop.location}.</span>}
          {activeTab === "voice" && <span>Farmer voice summary: Harvested dry, stored in clean bags, moisture tested at {crop.moisture}.</span>}
          {activeTab === "report" && <span>Grade {crop.grade} | Moisture {crop.moisture} | Listing status: {crop.status}</span>}
        </div>

        <div className="auth-form-grid" style={{ marginBottom: 14 }}>
          <input
            aria-label="Purchase request message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Message to farmer..."
          />
        </div>
        <button type="button" className="primary" disabled={submitting} onClick={sendPurchaseRequest}>
          {submitting ? "Sending..." : t.sendPurchaseRequest}
          <ChevronRight size={18} />
        </button>
      </section>
    </main>
  );
}
