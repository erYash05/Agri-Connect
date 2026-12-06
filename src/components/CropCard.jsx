import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, MapPinned, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { DEFAULT_CROP_IMAGE } from "../lib/api";
import { usePreferences } from "../context/PreferencesContext";

const MotionArticle = motion.article;

export function CropCard({ crop }) {
  const { lowData, t } = usePreferences();
  const [imgSrc, setImgSrc] = useState(crop.image || DEFAULT_CROP_IMAGE);

  const roomId = `crop:${crop.id}:farmer:${crop.farmerId || "direct"}`;

  return (
    <MotionArticle className="crop-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      {!lowData && (
        <img
          src={imgSrc}
          alt={crop.crop}
          loading="lazy"
          onError={() => setImgSrc(DEFAULT_CROP_IMAGE)}
        />
      )}
      <div className="crop-body">
        <div className="crop-title">
          <div>
            <h3>{crop.crop}</h3>
            <span>
              <MapPinned size={15} /> {crop.location}
            </span>
          </div>
          <b>Rs {crop.price}/q</b>
        </div>
        <div className="chips">
          <span>{crop.quantity}</span>
          <span>Grade {crop.grade}</span>
          <span>Moisture {crop.moisture}</span>
        </div>
        <div className="trust-row">
          <span>
            <ShieldCheck size={16} /> Trust {crop.trust}
          </span>
          <span>
            <CalendarDays size={16} /> {crop.availability}
          </span>
        </div>
        <div className="card-actions">
          <Link className="primary small" to={`/crop/${crop.id}`}>
            {t.viewDetails}
          </Link>
          <Link
            className="secondary small"
            to={`/negotiate/${encodeURIComponent(roomId)}?cropId=${encodeURIComponent(crop.id)}&farmerId=${encodeURIComponent(crop.farmerId || "")}`}
          >
            {t.negotiate}
          </Link>
        </div>
      </div>
    </MotionArticle>
  );
}
