import { motion } from "framer-motion";
import { CheckCircle2, LockKeyhole, ClipboardCheck, PackageCheck, Warehouse, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";

export function Metric({ label, value, icon: Icon }) {
  return (
    <article className="metric-card">
      {Icon && <Icon size={20} />}
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

const MotionArticle = motion.article;

export function FeatureCard({ icon: Icon, title, text }) {
  return (
    <MotionArticle className="feature-card" whileHover={{ y: -4 }}>
      {Icon && <Icon size={24} />}
      <h3>{title}</h3>
      <p>{text}</p>
    </MotionArticle>
  );
}

export function LiveStatus() {
  const { socketStatus } = useAuth();
  const label =
    socketStatus === "live"
      ? "Socket live"
      : socketStatus === "demo"
        ? "Offline demo active"
        : socketStatus === "connecting"
          ? "Connecting socket..."
          : socketStatus === "reconnecting"
            ? "Socket reconnecting"
            : "Not signed in";
  return <span className={`live-status ${socketStatus}`}>{label}</span>;
}

const DEFAULT_WORKFLOW = [
  { label: "Buyer deposit received", status: "Escrow funded", icon: LockKeyhole },
  { label: "Quality verification assigned", status: "Provider en route", icon: ClipboardCheck },
  { label: "Warehouse receipt generated", status: "Finance eligible", icon: Warehouse },
  { label: "Delivery confirmation pending", status: "Admin monitored", icon: PackageCheck },
];

export function ActivityPanel({ title = "Trust workflow", items = DEFAULT_WORKFLOW }) {
  return (
    <section className="activity-panel">
      <h2>{title}</h2>
      {items.map((item) => {
        const Icon = item.icon || CheckCircle2;
        return (
          <div className="activity-row" key={`${item.label}-${item.status}`}>
            <Icon size={20} />
            <div>
              <b>{item.label}</b>
              <span>{item.status}</span>
            </div>
            <CheckCircle2 size={18} />
          </div>
        );
      })}
    </section>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useNotifications();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className={`toast-card ${toast.type}`} key={toast.id}>
          <div>
            <b>{toast.title}</b>
            {toast.body && <p>{toast.body}</p>}
          </div>
          <button type="button" className="icon-button small-icon" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
