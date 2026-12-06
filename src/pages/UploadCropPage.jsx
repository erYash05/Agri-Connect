import { useState } from "react";
import { Gauge, Leaf, MapPinned, Sprout, UploadCloud } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { LiveStatus } from "../components/Common";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { usePreferences } from "../context/PreferencesContext";
import { apiRequest, localCreateCrop } from "../lib/api";

export function UploadCropPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { pushToast } = useNotifications();
  const { t } = usePreferences();

  const [form, setForm] = useState({
    commodity: "Soybean",
    variety: "JS-9560",
    quantityQuintal: "50",
    grade: "A",
    moisturePercent: "10",
    expectedPrice: "4700",
    village: "",
    district: "Indore",
    harvestFrom: "",
    harvestTo: "",
    mediaUrl: "",
  });
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setError("");
    try {
      if (session?.offlineDemo) {
        const localUrl = URL.createObjectURL(file);
        setForm((c) => ({ ...c, mediaUrl: localUrl }));
        setStatus(`Selected ${file.name} in offline demo mode.`);
      } else {
        const intent = await apiRequest("/api/uploads/intent", {
          method: "POST",
          body: JSON.stringify({ fileName: file.name, type: file.type.startsWith("video") ? "video" : "image" }),
        });
        setForm((c) => ({ ...c, mediaUrl: intent.url }));
        setStatus(`Upload intent generated (${intent.uploadId}) for ${file.name}.`);
      }
    } catch (err) {
      setError(err.message || "Could not prepare file upload.");
    } finally {
      setUploadingFile(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (session?.user?.role !== "farmer") {
      setError("Please login as a farmer before uploading a crop.");
      return;
    }

    const payload = {
      commodity: form.commodity.trim(),
      variety: form.variety.trim(),
      quantityQuintal: Number(form.quantityQuintal),
      grade: form.grade.trim() || "A",
      moisturePercent: Number(form.moisturePercent),
      expectedPrice: Number(form.expectedPrice),
      location: { village: form.village.trim(), district: form.district.trim(), state: "Madhya Pradesh" },
      harvestWindow: {
        from: form.harvestFrom ? new Date(form.harvestFrom).toISOString() : new Date().toISOString(),
        to: form.harvestTo ? new Date(form.harvestTo).toISOString() : undefined,
      },
      media: form.mediaUrl ? [{ url: form.mediaUrl.trim(), type: "image" }] : [],
    };

    setLoading(true);
    setStatus("");
    setError("");
    try {
      if (session.offlineDemo) {
        localCreateCrop(payload);
      } else {
        await apiRequest("/api/marketplace/crops", { method: "POST", body: JSON.stringify(payload) });
      }
      pushToast({ type: "success", title: "Crop listed", body: `${payload.commodity} added to marketplace.` });
      setStatus("Crop uploaded successfully. Opening marketplace...");
      setTimeout(() => navigate("/marketplace"), 500);
    } catch (err) {
      setError(err.message || "Crop upload failed.");
    } finally {
      setLoading(false);
    }
  };

  if (session?.user?.role !== "farmer") {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <span className="eyebrow">
            <Sprout size={16} /> Farmer only
          </span>
          <h1>Login as farmer to upload crop</h1>
          <p className="auth-muted">Crop upload is available only from a farmer account.</p>
          <div className="hero-actions">
            <Link className="primary" to="/register/farmer">
              Register farmer
            </Link>
            <Link className="secondary" to="/signin">
              {t.login}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <UploadCloud size={16} /> Farmer crop upload
          </span>
          <h1>{t.uploadCrop}</h1>
        </div>
        <LiveStatus />
      </div>
      <section className="upload-crop-layout">
        <form className="crop-upload-form" onSubmit={submit}>
          {error && <div className="form-error">{error}</div>}
          {status && <div className="form-success">{status}</div>}
          <div className="form-row">
            <label>
              Commodity
              <input required value={form.commodity} onChange={update("commodity")} placeholder="Soybean" />
            </label>
            <label>
              Variety
              <input value={form.variety} onChange={update("variety")} placeholder="JS-9560" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Quantity (quintal)
              <input required type="number" min="1" value={form.quantityQuintal} onChange={update("quantityQuintal")} />
            </label>
            <label>
              Expected price / quintal
              <input required type="number" min="1" value={form.expectedPrice} onChange={update("expectedPrice")} />
            </label>
          </div>
          <div className="form-row">
            <label>
              Quality grade
              <input required value={form.grade} onChange={update("grade")} placeholder="A" />
            </label>
            <label>
              Moisture %
              <input required type="number" step="0.1" min="0" max="40" value={form.moisturePercent} onChange={update("moisturePercent")} />
            </label>
          </div>
          <div className="form-row">
            <label>
              Village
              <input value={form.village} onChange={update("village")} placeholder="Sanwer" />
            </label>
            <label>
              District
              <input required value={form.district} onChange={update("district")} placeholder="Indore" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Harvest from
              <input type="date" value={form.harvestFrom} onChange={update("harvestFrom")} />
            </label>
            <label>
              Harvest to
              <input type="date" value={form.harvestTo} onChange={update("harvestTo")} />
            </label>
          </div>
          <div className="form-row">
            <label>
              Upload crop file (via /api/uploads/intent)
              <input type="file" accept="image/*,video/*" onChange={handleFileSelect} disabled={uploadingFile} />
            </label>
            <label>
              Crop image URL
              <input value={form.mediaUrl} onChange={update("mediaUrl")} placeholder="https://..." />
            </label>
          </div>
          <button className="primary full" type="submit" disabled={loading || uploadingFile}>
            {loading ? "Uploading..." : "Upload crop listing"}
          </button>
        </form>
        <aside className="auth-side-panel">
          <h2>Listing preview</h2>
          <div className="activity-row">
            <Leaf size={20} />
            <div>
              <b>
                {form.commodity} {form.variety}
              </b>
              <span>{form.quantityQuintal} quintal</span>
            </div>
          </div>
          <div className="activity-row">
            <Gauge size={20} />
            <div>
              <b>Rs {form.expectedPrice}/q</b>
              <span>
                Grade {form.grade}, moisture {form.moisturePercent}%
              </span>
            </div>
          </div>
          <div className="activity-row">
            <MapPinned size={20} />
            <div>
              <b>
                {form.village || "Village"}, {form.district}
              </b>
              <span>Marketplace ready</span>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
