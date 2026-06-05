import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Bot,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  CloudSun,
  Download,
  FileAudio,
  FileImage,
  Filter,
  Gauge,
  Globe2,
  HandCoins,
  Headphones,
  Languages,
  Leaf,
  LocateFixed,
  LockKeyhole,
  MapPinned,
  Menu,
  MessageCircle,
  Mic,
  Moon,
  PackageCheck,
  Phone,
  Route as RouteIcon,
  Search,
  Send,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Tractor,
  Truck,
  UploadCloud,
  Users,
  Warehouse,
  WifiOff,
  X,
} from "lucide-react";
import { apiRequest, clearSession, getLocalCrops, getSession, localCreateCrop, localLogin, localRegister, saveSession } from "./lib/api";
import { connectSocket, disconnectSocket, getSocket } from "./lib/socket";
import "./App.css";

const copy = {
  en: {
    app: "AgriConnect",
    hero: "Direct crop trade with live mandi prices, escrow trust, and rural-first tools.",
    subhero:
      "Farmers, buyers, service providers, warehouses, and finance partners meet in one verified marketplace.",
    cta: "Open marketplace",
    login: "Login",
    register: "Register",
    today: "Today's MSP",
    bestMandi: "Best mandi to sell soybean today",
    lowData: "Minimal data",
    voice: "Voice assist",
  },
  hi: {
    app: "एग्रीकनेक्ट",
    hero: "लाइव मंडी भाव, एस्क्रो भरोसा और ग्रामीण उपयोग के साथ सीधा फसल व्यापार।",
    subhero: "किसान, खरीदार, सेवा प्रदाता, वेयरहाउस और वित्त भागीदार एक सत्यापित बाजार में।",
    cta: "बाजार खोलें",
    login: "लॉगिन",
    register: "रजिस्टर",
    today: "आज का MSP",
    bestMandi: "आज सोयाबीन बेचने की श्रेष्ठ मंडी",
    lowData: "कम डेटा",
    voice: "वॉइस सहायता",
  },
};

const roles = [
  { key: "farmer", label: "Farmer", icon: Sprout, metric: "42 offers", color: "green" },
  { key: "buyer", label: "Buyer", icon: ShoppingBasket, metric: "128 crops", color: "amber" },
  { key: "provider", label: "Service Provider", icon: Truck, metric: "18 routes", color: "orange" },
  { key: "admin", label: "Admin", icon: ShieldCheck, metric: "7 flags", color: "slate" },
  { key: "finance", label: "Warehouse / Finance", icon: Warehouse, metric: "31 receipts", color: "blue" },
];

const prices = [
  { commodity: "Soybean", mandi: "Indore", district: "Indore", min: 4420, max: 4860, modal: 4680, date: "2026-05-25" },
  { commodity: "Wheat", mandi: "Ujjain", district: "Ujjain", min: 2325, max: 2580, modal: 2460, date: "2026-05-25" },
  { commodity: "Gram", mandi: "Dewas", district: "Dewas", min: 5980, max: 6410, modal: 6210, date: "2026-05-25" },
  { commodity: "Maize", mandi: "Bhopal", district: "Bhopal", min: 2180, max: 2390, modal: 2265, date: "2026-05-25" },
  { commodity: "Mustard", mandi: "Mandsaur", district: "Mandsaur", min: 5520, max: 5890, modal: 5710, date: "2026-05-25" },
];

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function normalizePrice(item) {
  return {
    commodity: item.commodity,
    mandi: item.mandi,
    district: item.district,
    min: Number(item.minPrice ?? item.min ?? 0),
    max: Number(item.maxPrice ?? item.max ?? 0),
    modal: Number(item.modalPrice ?? item.modal ?? 0),
    date: item.arrivalDate ?? item.date,
  };
}

function useLivePrices() {
  const [livePrices, setLivePrices] = useState(prices);

  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/api/market-prices`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("Price API unavailable"))))
      .then((records) => {
        if (mounted && Array.isArray(records) && records.length) {
          setLivePrices(records.map(normalizePrice).filter((item) => item.commodity && item.mandi));
        }
      })
      .catch(() => setLivePrices(prices));

    return () => {
      mounted = false;
    };
  }, []);

  return livePrices;
}

const crops = [
  {
    id: "soybean-a1",
    crop: "Soybean JS-9560",
    farmer: "Ramesh Patel",
    location: "Sanwer, Indore",
    quantity: "72 quintal",
    grade: "A",
    moisture: "9.8%",
    price: 4725,
    availability: "May 28 - Jun 4",
    trust: 92,
    image:
      "https://images.unsplash.com/photo-1602511791447-4d421e705a0c?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "wheat-a2",
    crop: "Sharbati Wheat",
    farmer: "Meena Dhakad",
    location: "Sehore",
    quantity: "110 quintal",
    grade: "Premium",
    moisture: "10.5%",
    price: 2575,
    availability: "Ready now",
    trust: 96,
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "gram-a3",
    crop: "Desi Gram",
    farmer: "Iqbal Khan",
    location: "Dewas",
    quantity: "48 quintal",
    grade: "A",
    moisture: "8.9%",
    price: 6230,
    availability: "Jun 1 - Jun 8",
    trust: 88,
    image:
      "https://images.unsplash.com/photo-1621955964441-c173e01c135b?auto=format&fit=crop&w=1200&q=80",
  },
];

function normalizeCrop(item) {
  return {
    id: item._id || item.id,
    crop: `${item.commodity || item.crop}${item.variety ? ` ${item.variety}` : ""}`,
    farmer: item.farmer?.name || item.farmer || "Verified farmer",
    location: [item.location?.village, item.location?.district].filter(Boolean).join(", ") || item.location || "Madhya Pradesh",
    quantity: `${item.quantityQuintal || item.quantity || 0} quintal`,
    grade: item.grade || "A",
    moisture: `${item.moisturePercent ?? item.moisture ?? 0}%`,
    price: item.expectedPrice || item.price,
    availability: item.harvestWindow?.from ? `${new Date(item.harvestWindow.from).toLocaleDateString()} onward` : item.availability || "Ready soon",
    trust: item.farmer?.trustScore || item.trust || 82,
    image: item.media?.[0]?.url || "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80",
  };
}

const chat = [
  { from: "Buyer", text: "Can you confirm moisture with a local quality agent?", time: "10:31" },
  { from: "Farmer", text: "Yes. Verification slot is available today after 4 PM.", time: "10:32" },
  { from: "Buyer", text: "Offering Rs 4,760 if logistics pickup is included.", time: "10:35" },
];

const activity = [
  { label: "Buyer deposit received", status: "Escrow funded", icon: LockKeyhole },
  { label: "Quality verification assigned", status: "Provider en route", icon: ClipboardCheck },
  { label: "Warehouse receipt generated", status: "Finance eligible", icon: Warehouse },
  { label: "Delivery confirmation pending", status: "Admin monitored", icon: PackageCheck },
];

const prediction = [
  { day: "Mon", soybean: 4620, wheat: 2420, gram: 6080 },
  { day: "Tue", soybean: 4680, wheat: 2460, gram: 6150 },
  { day: "Wed", soybean: 4710, wheat: 2490, gram: 6210 },
  { day: "Thu", soybean: 4785, wheat: 2510, gram: 6320 },
  { day: "Fri", soybean: 4860, wheat: 2535, gram: 6380 },
];

function Shell({ children }) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState("en");
  const [dark, setDark] = useState(false);
  const [lowData, setLowData] = useState(false);
  const [session, setSession] = useState(() => getSession());
  const t = copy[lang];

  useEffect(() => {
    if (!session?.token) return undefined;
    const socket = connectSocket(session.token, session.user?.role);
    socket?.on("notification:new", (notification) => {
      console.info("Live notification:", notification.title || notification.body);
    });
    return () => socket?.off("notification:new");
  }, [session]);

  const logout = () => {
    disconnectSocket();
    clearSession();
    setSession(null);
  };

  return (
    <div className={`app-shell ${dark ? "dark" : ""} ${lowData ? "low-data" : ""}`}>
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <Leaf size={22} />
          </span>
          <span>{t.app}</span>
        </Link>
        <nav className={`nav ${open ? "open" : ""}`}>
          <NavLink to="/marketplace">Marketplace</NavLink>
          {session?.user ? (
            <>
              <NavLink to={`/dashboard/${session.user.role}`}>Dashboard</NavLink>
              <NavLink to="/warehouse">WRS</NavLink>
              <NavLink to="/escrow">Escrow</NavLink>
              {session.user.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
            </>
          ) : (
            <>
              <NavLink to="/auth">Register</NavLink>
              <NavLink to="/signin">Sign in</NavLink>
            </>
          )}
        </nav>
        <div className="top-actions">
          <button className="icon-button" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label="Toggle language">
            <Languages size={18} />
          </button>
          <button className="icon-button" onClick={() => setLowData(!lowData)} aria-label="Toggle minimal data">
            <WifiOff size={18} />
          </button>
          <button className="icon-button" onClick={() => setDark(!dark)} aria-label="Toggle theme">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {session?.user ? (
            <>
              <Link className="secondary small" to={`/dashboard/${session.user.role}`}>{session.user.name}</Link>
              <button className="primary small" onClick={logout}>Logout</button>
            </>
          ) : (
            <Link className="primary small" to="/signin">{t.login}</Link>
          )}
          <button className="icon-button menu" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>
      {children({ t, lang, lowData, session, setSession })}
    </div>
  );
}

function PriceTicker({ t }) {
  const livePrices = useLivePrices();
  return (
    <section className="ticker" aria-label={t.today}>
      <div className="ticker-title"><Sparkles size={18} /> {t.today}</div>
      <div className="ticker-track">
        {livePrices.concat(livePrices).map((item, index) => (
          <span className="ticker-pill" key={`${item.commodity}-${index}`}>
            {item.commodity} <b>Rs {item.modal}</b> {item.mandi}
          </span>
        ))}
      </div>
    </section>
  );
}

function Landing({ t }) {
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <motion.span className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <BadgeCheck size={16} /> Verified rural trade network
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            {t.hero}
          </motion.h1>
          <p>{t.subhero}</p>
          <div className="hero-actions">
            <Link className="primary" to="/marketplace">{t.cta}<ArrowRight size={18} /></Link>
            <Link className="secondary" to="/auth">{t.register}</Link>
          </div>
          <div className="hero-stats">
            {["Rs 8.4Cr trade secured", "31k farmers onboarded", "18 min avg negotiation"].map((stat) => (
              <div key={stat}><strong>{stat.split(" ")[0]}</strong><span>{stat.replace(stat.split(" ")[0], "")}</span></div>
            ))}
          </div>
        </div>
        <div className="hero-visual">
          <img src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80" alt="Farmer using digital marketplace" />
          <div className="floating-card live">
            <CloudSun size={20} />
            <span>Indore mandi live</span>
            <b>+4.8%</b>
          </div>
          <div className="floating-card escrow">
            <LockKeyhole size={20} />
            <span>Escrow protected</span>
            <b>Rs 3.4L</b>
          </div>
        </div>
      </section>
      <PriceTicker t={t} />
      <section className="section-grid">
        <FeatureCard icon={ShoppingBasket} title="Direct marketplace" text="Crop listing, purchase requests, negotiation, delivery tracking, and buyer recommendations." />
        <FeatureCard icon={Truck} title="Middlemen transformed" text="Verified logistics, quality agents, collection centers, onboarding facilitators, ratings, and fee caps." />
        <FeatureCard icon={HandCoins} title="Escrow trust workflow" text="Buyer deposits are held until quality and delivery confirmations release payment to farmers." />
        <FeatureCard icon={Warehouse} title="Warehouse financing" text="Digital receipts, storage timelines, financing eligibility, and deferred selling estimators." />
      </section>
      <HowItWorks />
    </main>
  );
}

function PrimaryDashboard({ t }) {
  return (
    <main className="page">
      <section className="primary-dashboard">
        <div>
          <span className="eyebrow"><Leaf size={16} /> Primary dashboard</span>
          <h1>{t.hero}</h1>
          <p>{t.subhero}</p>
          <div className="hero-actions">
            <Link className="primary" to="/register/farmer"><Sprout size={18} /> Register as farmer</Link>
            <Link className="secondary" to="/register/buyer"><ShoppingBasket size={18} /> Register as buyer</Link>
            <Link className="secondary" to="/signin">Login</Link>
          </div>
        </div>
        <div className="primary-dashboard-panel">
          <h2>Before login</h2>
          <div className="activity-row"><Gauge size={20} /><b>Live mandi prices</b><span>Visible to all</span></div>
          <div className="activity-row"><ShieldCheck size={20} /><b>Verified marketplace</b><span>Register to trade</span></div>
          <div className="activity-row"><LockKeyhole size={20} /><b>Escrow workflow</b><span>Available after login</span></div>
        </div>
      </section>
      <PriceTicker t={t} />
      <section className="section-grid compact">
        <FeatureCard icon={Sprout} title="Farmer dashboard" text="Crop upload, buyer requests, price recommendations, escrow status, and WRS finance." />
        <FeatureCard icon={ShoppingBasket} title="Buyer dashboard" text="Crop discovery, connection requests, live bids, escrow funding, and delivery tracking." />
        <FeatureCard icon={MessageCircle} title="Socket.io live trade" text="Notifications, negotiation rooms, chat, typing, and bid updates after login." />
      </section>
    </main>
  );
}

function FeatureCard({ icon: Icon, title, text }) {
  return (
    <motion.article className="feature-card" whileHover={{ y: -4 }}>
      <Icon size={24} />
      <h3>{title}</h3>
      <p>{text}</p>
    </motion.article>
  );
}

function HowItWorks() {
  return (
    <section className="panel-section">
      <div className="section-heading">
        <span className="eyebrow"><RouteIcon size={16} /> How platform works</span>
        <h2>From crop upload to verified payment release.</h2>
      </div>
      <div className="timeline-grid">
        {["Upload crop", "Compare mandi price", "Negotiate live", "Fund escrow", "Verify delivery", "Release payment"].map((step, index) => (
          <div className="timeline-step" key={step}>
            <span>{index + 1}</span>
            <b>{step}</b>
          </div>
        ))}
      </div>
    </section>
  );
}

function Marketplace() {
  const [marketCrops, setMarketCrops] = useState(() => [...getLocalCrops().map(normalizeCrop), ...crops]);

  useEffect(() => {
    let mounted = true;
    apiRequest("/api/marketplace/crops")
      .then((records) => {
        if (mounted && Array.isArray(records)) {
          setMarketCrops([...getLocalCrops().map(normalizeCrop), ...records.map(normalizeCrop), ...crops]);
        }
      })
      .catch(() => setMarketCrops([...getLocalCrops().map(normalizeCrop), ...crops]));
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow"><LocateFixed size={16} /> Madhya Pradesh live market</span>
          <h1>Marketplace</h1>
        </div>
        <div className="searchbar"><Search size={18} /><input placeholder="Search crop, mandi, village" /><Filter size={18} /></div>
      </div>
      <div className="market-layout">
        <aside className="filter-panel">
          <h3>Filters</h3>
          {["Commodity", "District", "Grade", "Moisture", "Availability", "Escrow ready"].map((item) => (
            <label key={item}><input type="checkbox" /> {item}</label>
          ))}
          <button className="secondary full">Apply filters</button>
        </aside>
        <section className="crop-grid">
          {marketCrops.map((crop) => <CropCard crop={crop} key={crop.id} />)}
        </section>
      </div>
    </main>
  );
}

function CropCard({ crop }) {
  return (
    <motion.article className="crop-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <img src={crop.image} alt={crop.crop} />
      <div className="crop-body">
        <div className="crop-title">
          <div>
            <h3>{crop.crop}</h3>
            <span><MapPinned size={15} /> {crop.location}</span>
          </div>
          <b>Rs {crop.price}</b>
        </div>
        <div className="chips">
          <span>{crop.quantity}</span><span>Grade {crop.grade}</span><span>Moisture {crop.moisture}</span>
        </div>
        <div className="trust-row">
          <span><ShieldCheck size={16} /> Trust score {crop.trust}</span>
          <span><CalendarDays size={16} /> {crop.availability}</span>
        </div>
        <div className="card-actions">
          <Link className="primary small" to={`/crop/${crop.id}`}>View details</Link>
          <Link className="secondary small" to="/negotiate">Negotiate</Link>
        </div>
      </div>
    </motion.article>
  );
}

function CropDetails() {
  const { id } = useParams();
  const crop = crops.find((item) => item.id === id) || crops[0];
  return (
    <main className="page details-page">
      <img className="details-image" src={crop.image} alt={crop.crop} />
      <section className="details-panel">
        <span className="eyebrow"><ShieldCheck size={16} /> Verified farmer listing</span>
        <h1>{crop.crop}</h1>
        <p>{crop.farmer} from {crop.location} has listed {crop.quantity} with expected price Rs {crop.price}/quintal.</p>
        <div className="metric-grid">
          <Metric label="Quality grade" value={crop.grade} />
          <Metric label="Moisture" value={crop.moisture} />
          <Metric label="Trust score" value={crop.trust} />
          <Metric label="Available" value={crop.availability} />
        </div>
        <div className="upload-strip">
          <span><FileImage size={18} /> Images</span>
          <span><FileAudio size={18} /> Voice note</span>
          <span><UploadCloud size={18} /> Quality report</span>
        </div>
        <Link className="primary" to="/negotiate">Send purchase request<ChevronRight size={18} /></Link>
      </section>
    </main>
  );
}

function Dashboard({ role = "farmer" }) {
  if (role === "farmer") return <FarmerDashboard />;
  if (role === "buyer") return <BuyerDashboard />;
  const activeRole = roles.find((item) => item.key === role) || roles[0];
  const ActiveRoleIcon = activeRole.icon;
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow"><ActiveRoleIcon size={16} /> Role dashboard</span>
          <h1>{activeRole.label} Dashboard</h1>
        </div>
        <button className="primary"><Mic size={18} /> Voice action</button>
      </div>
      <section className="dashboard-grid">
        <Metric label="Open negotiations" value={activeRole.metric} icon={MessageCircle} />
        <Metric label="Escrow protected" value="Rs 14.8L" icon={LockKeyhole} />
        <Metric label="Live alerts" value="23" icon={Bell} />
        <Metric label="Trust score" value="94/100" icon={Gauge} />
      </section>
      <section className="two-col">
        <PriceDashboard />
        <ActivityPanel />
      </section>
      <section className="section-grid compact">
        <FeatureCard icon={Bot} title="AI crop advisory" text="Predicts price movement, flags fraud risk, and suggests best buyer fit." />
        <FeatureCard icon={Truck} title="Route optimization" text="Assigns verified local providers and updates delivery status live." />
        <FeatureCard icon={Phone} title="Low-literacy support" text="Large action controls, voice prompts, Hindi labels, and offline-friendly caching." />
      </section>
    </main>
  );
}

function LiveStatus({ session }) {
  const [status, setStatus] = useState(session?.offlineDemo ? "demo" : session?.token ? "connecting" : "offline");

  useEffect(() => {
    if (session?.offlineDemo) {
      return undefined;
    }
    if (!session?.token) return undefined;
    const socket = connectSocket(session.token, session.user?.role);
    const ready = () => setStatus("live");
    const offline = () => setStatus("reconnecting");
    socket?.on("socket:ready", ready);
    socket?.on("connect", ready);
    socket?.on("disconnect", offline);
    return () => {
      socket?.off("socket:ready", ready);
      socket?.off("connect", ready);
      socket?.off("disconnect", offline);
    };
  }, [session]);

  const label = status === "live" ? "Socket live" : status === "demo" ? "Demo login active" : "Socket reconnecting";
  return <span className={`live-status ${status}`}>{label}</span>;
}

function RoleSocketPanel({ role }) {
  const session = getSession();
  const [events, setEvents] = useState([]);
  const isFarmer = role === "farmer";

  useEffect(() => {
    if (!session?.token) return undefined;
    const socket = connectSocket(session.token, session.user?.role);
    const roleEventNames = isFarmer ? ["farmer:connectionRequest", "farmer:newBid"] : ["buyer:connectionResponse", "buyer:counterOffer", "buyer:requestSent", "buyer:bidSent"];
    const handlers = roleEventNames.map((eventName) => {
      const handler = (payload) => setEvents((current) => [{ eventName, payload, at: new Date().toLocaleTimeString() }, ...current].slice(0, 5));
      socket?.on(eventName, handler);
      return [eventName, handler];
    });
    socket?.emit("auth:joinRole", { role });
    return () => handlers.forEach(([eventName, handler]) => socket?.off(eventName, handler));
  }, [isFarmer, role, session]);

  const sendDemoEvent = () => {
    const socket = getSocket() || connectSocket(session?.token, session?.user?.role);
    if (!socket) {
      setEvents((current) => [{ eventName: "socket:offline", payload: { message: "Start backend for live socket delivery." }, at: new Date().toLocaleTimeString() }, ...current].slice(0, 5));
      return;
    }
    if (isFarmer) {
      socket.emit("farmer:counterOffer", {
        buyerId: "demo-buyer",
        cropListingId: "demo-soybean",
        pricePerQuintal: 4780,
        message: "Farmer counter offer sent separately to buyer socket.",
      });
    } else {
      socket.emit("buyer:bid", {
        farmerId: "demo-farmer",
        cropListingId: "demo-soybean",
        pricePerQuintal: 4760,
        quantityQuintal: 72,
        message: "Buyer bid sent separately to farmer socket.",
      });
    }
  };

  return (
    <section className="activity-panel">
      <h2>{isFarmer ? "Farmer socket inbox" : "Buyer socket inbox"}</h2>
      <button className="primary full" onClick={sendDemoEvent}>
        <Send size={18} /> {isFarmer ? "Send farmer counter offer" : "Send buyer bid"}
      </button>
      <div className="socket-event-list">
        {events.length === 0 ? (
          <div className="empty-state">No role-specific socket events yet.</div>
        ) : (
          events.map((event) => (
            <div className="socket-event" key={`${event.eventName}-${event.at}-${event.payload?.message || event.payload?.pricePerQuintal}`}>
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

function FarmerDashboard() {
  const session = getSession();
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow"><Sprout size={16} /> Farmer workspace</span>
          <h1>Farmer Dashboard</h1>
        </div>
        <LiveStatus session={session} />
      </div>
      <section className="dashboard-grid">
        <Metric label="Active crop listings" value="8" icon={Leaf} />
        <Metric label="Buyer requests" value="14" icon={MessageCircle} />
        <Metric label="Escrow awaiting release" value="Rs 3.42L" icon={LockKeyhole} />
        <Metric label="Trust score" value="92/100" icon={ShieldCheck} />
      </section>
      <section className="two-col">
        <section className="chart-panel">
          <div className="section-heading inline">
            <div>
              <span className="eyebrow"><UploadCloud size={16} /> Crop listing flow</span>
              <h2>Sell directly today</h2>
            </div>
            <Link className="primary small" to="/farmer/upload-crop">Upload crop</Link>
          </div>
          <div className="farmer-actions">
            <Link className="action-tile" to="/farmer/upload-crop"><CheckCircle2 size={18} /> Add crop photos</Link>
            <Link className="action-tile" to="/farmer/upload-crop"><CheckCircle2 size={18} /> Set expected price</Link>
            <Link className="action-tile" to="/dashboard/farmer"><CheckCircle2 size={18} /> Check best mandi</Link>
            <Link className="action-tile" to="/negotiate"><CheckCircle2 size={18} /> Accept buyer bid</Link>
          </div>
        </section>
        <RoleSocketPanel role="farmer" />
      </section>
      <section className="section-grid compact">
        <FeatureCard icon={Gauge} title="Best mandi recommendation" text="Soybean is strongest at Indore by latest modal price." />
        <FeatureCard icon={Warehouse} title="Warehouse finance" text="Use receipt financing to wait for a better selling window." />
        <FeatureCard icon={Mic} title="Voice-first actions" text="Large controls and voice prompts support low-literacy workflows." />
      </section>
    </main>
  );
}

function BuyerDashboard() {
  const session = getSession();
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow"><ShoppingBasket size={16} /> Buyer procurement</span>
          <h1>Buyer Dashboard</h1>
        </div>
        <LiveStatus session={session} />
      </div>
      <section className="dashboard-grid">
        <Metric label="Matched crops" value="128" icon={Search} />
        <Metric label="Live negotiations" value="11" icon={MessageCircle} />
        <Metric label="Escrow funded" value="Rs 18.6L" icon={LockKeyhole} />
        <Metric label="Delivery tracking" value="6 active" icon={Truck} />
      </section>
      <section className="two-col">
        <PriceDashboard />
        <RoleSocketPanel role="buyer" />
      </section>
      <section className="two-col">
        <section className="activity-panel">
          <h2>Procurement queue</h2>
          {["Soybean A grade: counter Rs 4,760/q", "Wheat Sharbati: quality check pending", "Gram: logistics quote received", "Escrow release notification sent"].map((item) => (
            <div className="activity-row" key={item}><ShoppingBasket size={20} /><b>{item}</b><ChevronRight size={18} /></div>
          ))}
        </section>
        <ActivityPanel />
      </section>
      <section className="section-grid compact">
        <FeatureCard icon={ShieldCheck} title="Verified farmers" text="Filter by KYC, trust score, quality grade, and harvest window." />
        <FeatureCard icon={Send} title="Socket negotiation" text="Send connection requests, counter offers, chat, files, and voice notes live." />
        <FeatureCard icon={RouteIcon} title="Delivery control" text="Assign service providers and receive real-time logistics updates." />
      </section>
    </main>
  );
}

function UploadCropPage() {
  const navigate = useNavigate();
  const session = getSession();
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
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (session?.user?.role !== "farmer") {
      setStatus("Please register or login as a farmer before uploading a crop.");
      return;
    }

    const payload = {
      commodity: form.commodity,
      variety: form.variety,
      quantityQuintal: Number(form.quantityQuintal),
      grade: form.grade,
      moisturePercent: Number(form.moisturePercent),
      expectedPrice: Number(form.expectedPrice),
      location: { village: form.village, district: form.district, state: "Madhya Pradesh" },
      harvestWindow: {
        from: form.harvestFrom ? new Date(form.harvestFrom).toISOString() : new Date().toISOString(),
        to: form.harvestTo ? new Date(form.harvestTo).toISOString() : undefined,
      },
      media: form.mediaUrl ? [{ url: form.mediaUrl, type: "image" }] : [],
    };

    setLoading(true);
    setStatus("");
    try {
      if (session.offlineDemo) {
        localCreateCrop(payload);
      } else {
        await apiRequest("/api/marketplace/crops", { method: "POST", body: JSON.stringify(payload) });
      }
      setStatus("Crop uploaded successfully. Opening marketplace...");
      setTimeout(() => navigate("/marketplace"), 500);
    } catch (error) {
      try {
        localCreateCrop(payload);
        setStatus("Backend was unavailable, so crop was saved in demo mode. Opening marketplace...");
        setTimeout(() => navigate("/marketplace"), 500);
      } catch {
        setStatus(error.message || "Crop upload failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (session?.user?.role !== "farmer") {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <span className="eyebrow"><Sprout size={16} /> Farmer only</span>
          <h1>Login as farmer to upload crop</h1>
          <p className="auth-muted">Crop upload is available only from a farmer account.</p>
          <div className="hero-actions">
            <Link className="primary" to="/register/farmer">Register farmer</Link>
            <Link className="secondary" to="/signin">Login</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <span className="eyebrow"><UploadCloud size={16} /> Farmer crop upload</span>
          <h1>Upload crop</h1>
        </div>
        <LiveStatus session={session} />
      </div>
      <section className="upload-crop-layout">
        <form className="crop-upload-form" onSubmit={submit}>
          {status && <div className="form-success">{status}</div>}
          <div className="form-row">
            <label>Commodity<input required value={form.commodity} onChange={update("commodity")} placeholder="Soybean" /></label>
            <label>Variety<input value={form.variety} onChange={update("variety")} placeholder="JS-9560" /></label>
          </div>
          <div className="form-row">
            <label>Quantity (quintal)<input required type="number" min="1" value={form.quantityQuintal} onChange={update("quantityQuintal")} /></label>
            <label>Expected price / quintal<input required type="number" min="1" value={form.expectedPrice} onChange={update("expectedPrice")} /></label>
          </div>
          <div className="form-row">
            <label>Quality grade<input required value={form.grade} onChange={update("grade")} placeholder="A" /></label>
            <label>Moisture %<input required type="number" step="0.1" min="0" max="40" value={form.moisturePercent} onChange={update("moisturePercent")} /></label>
          </div>
          <div className="form-row">
            <label>Village<input value={form.village} onChange={update("village")} placeholder="Sanwer" /></label>
            <label>District<input required value={form.district} onChange={update("district")} placeholder="Indore" /></label>
          </div>
          <div className="form-row">
            <label>Harvest from<input type="date" value={form.harvestFrom} onChange={update("harvestFrom")} /></label>
            <label>Harvest to<input type="date" value={form.harvestTo} onChange={update("harvestTo")} /></label>
          </div>
          <label>Crop image URL<input value={form.mediaUrl} onChange={update("mediaUrl")} placeholder="https://..." /></label>
          <button className="primary full" type="submit" disabled={loading}>{loading ? "Uploading..." : "Upload crop listing"}</button>
        </form>
        <aside className="auth-side-panel">
          <h2>Listing preview</h2>
          <div className="activity-row"><Leaf size={20} /><b>{form.commodity} {form.variety}</b><span>{form.quantityQuintal} quintal</span></div>
          <div className="activity-row"><Gauge size={20} /><b>Rs {form.expectedPrice}/q</b><span>Grade {form.grade}, moisture {form.moisturePercent}%</span></div>
          <div className="activity-row"><MapPinned size={20} /><b>{form.village || "Village"}, {form.district}</b><span>Marketplace ready</span></div>
        </aside>
      </section>
    </main>
  );
}

function PriceDashboard() {
  const livePrices = useLivePrices();
  const best = livePrices.reduce((winner, item) => (item.modal > winner.modal ? item : winner), livePrices[0]);
  return (
    <section className="chart-panel">
      <div className="section-heading inline">
        <div>
          <span className="eyebrow"><LineChartIcon /> Today's MSP</span>
          <h2>Commodity comparison</h2>
        </div>
        <span className="recommendation">Best soybean mandi: {best.mandi}</span>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={livePrices}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="commodity" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="min" fill="#83b735" radius={[6, 6, 0, 0]} />
          <Bar dataKey="modal" fill="#f4a62a" radius={[6, 6, 0, 0]} />
          <Bar dataKey="max" fill="#db6b2b" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}

function LineChartIcon() {
  return <Gauge size={16} />;
}

function ActivityPanel() {
  return (
    <section className="activity-panel">
      <h2>Trust workflow</h2>
      {activity.map(({ label, status, icon: Icon }) => (
        <div className="activity-row" key={label}>
          <Icon size={20} />
          <div><b>{label}</b><span>{status}</span></div>
          <CheckCircle2 size={18} />
        </div>
      ))}
    </section>
  );
}

function Metric({ label, value, icon: Icon }) {
  return (
    <article className="metric-card">
      {Icon && <Icon size={20} />}
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Negotiation() {
  const [offer, setOffer] = useState(4760);
  return (
    <main className="page negotiate-layout">
      <section className="chat-panel">
        <div className="chat-head">
          <div><h1>Live negotiation</h1><span>Socket room: soybean-a1-ramesh-buyer42</span></div>
          <BadgeCheck />
        </div>
        <div className="messages">
          {chat.map((message) => (
            <div className={`message ${message.from === "Buyer" ? "buyer" : "farmer"}`} key={message.text}>
              <b>{message.from}</b>
              <p>{message.text}</p>
              <span>{message.time}</span>
            </div>
          ))}
          <div className="typing">Farmer is typing...</div>
        </div>
        <div className="compose">
          <button className="icon-button"><FileImage size={18} /></button>
          <button className="icon-button"><Mic size={18} /></button>
          <input placeholder="Discuss price, quality, pickup..." />
          <button className="primary small"><Send size={17} /></button>
        </div>
      </section>
      <aside className="offer-panel">
        <h2>Counter offer</h2>
        <div className="offer-value">Rs {offer}/q</div>
        <input type="range" min="4400" max="5000" value={offer} onChange={(event) => setOffer(event.target.value)} />
        <button className="primary full">Send live bid</button>
        <button className="secondary full">Accept farmer offer</button>
        <div className="mini-list">
          <span>Unread: 3</span>
          <span>Reconnect: healthy</span>
          <span>Escrow ready: yes</span>
        </div>
      </aside>
    </main>
  );
}

function WarehouseFinance() {
  return (
    <main className="page">
      <div className="page-head"><div><span className="eyebrow"><Warehouse size={16} /> Warehouse receipt financing</span><h1>WRS Dashboard</h1></div></div>
      <section className="two-col">
        <section className="chart-panel">
          <h2>Storage timeline</h2>
          <ResponsiveContainer width="100%" height={270}>
            <AreaChart data={prediction}>
              <defs>
                <linearGradient id="gain" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#83b735" stopOpacity={0.7} />
                  <stop offset="95%" stopColor="#83b735" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" /><YAxis /><Tooltip />
              <Area dataKey="soybean" stroke="#3f8f36" fill="url(#gain)" />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section className="activity-panel">
          <h2>Digital receipt</h2>
          <Metric label="Stored crop" value="72 q Soybean" />
          <Metric label="Finance eligibility" value="Rs 2.41L" />
          <Metric label="Premium gain estimate" value="+Rs 18,400" />
          <button className="primary full"><Download size={18} /> Download receipt</button>
        </section>
      </section>
    </main>
  );
}

function Escrow() {
  return (
    <main className="page">
      <div className="page-head"><div><span className="eyebrow"><LockKeyhole size={16} /> Escrow tracking</span><h1>Payment protection</h1></div></div>
      <section className="escrow-flow">
        {["Buyer deposits", "Held in escrow", "Quality verified", "Delivery confirmed", "Farmer paid"].map((step, index) => (
          <div className="escrow-step" key={step}>
            <span>{index + 1}</span>
            <b>{step}</b>
            <small>{index < 3 ? "Completed" : "Pending"}</small>
          </div>
        ))}
      </section>
      <section className="two-col">
        <ActivityPanel />
        <section className="chart-panel">
          <h2>Transaction history</h2>
          <div className="receipt">
            <span>Invoice AGR-2026-0525</span>
            <b>Rs 3,42,720</b>
            <button className="secondary small"><Download size={16} /> Receipt</button>
          </div>
          <div className="receipt">
            <span>Dispute window</span>
            <b>24 hours left</b>
            <button className="secondary small">Raise dispute</button>
          </div>
        </section>
      </section>
    </main>
  );
}

function Admin() {
  return (
    <main className="page">
      <div className="page-head"><div><span className="eyebrow"><ShieldCheck size={16} /> Admin panel</span><h1>Fraud, dispute, and trade monitoring</h1></div></div>
      <section className="dashboard-grid">
        <Metric label="Total farmers" value="31,240" icon={Users} />
        <Metric label="Active buyers" value="4,820" icon={Building2} />
        <Metric label="Trade volume" value="Rs 8.4Cr" icon={CircleDollarSign} />
        <Metric label="Open disputes" value="12" icon={Headphones} />
      </section>
      <section className="two-col">
        <section className="chart-panel">
          <h2>District-wise analytics</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={prediction}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" /><YAxis /><Tooltip />
              <Line dataKey="soybean" stroke="#3f8f36" strokeWidth={3} />
              <Line dataKey="wheat" stroke="#f4a62a" strokeWidth={3} />
              <Line dataKey="gram" stroke="#db6b2b" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </section>
        <section className="activity-panel">
          <h2>Controls</h2>
          {["Service fee cap: 2.5%", "Fraud detection flags: 7", "KYC queue: 34", "MSP cron health: fresh"].map((item) => (
            <div className="activity-row" key={item}><ShieldCheck size={20} /><b>{item}</b><ChevronRight size={18} /></div>
          ))}
        </section>
      </section>
    </main>
  );
}

function Auth({ setSession }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow"><Globe2 size={16} /> Hindi + English onboarding</span>
        <h1>Choose your registration</h1>
        <p className="auth-muted">Farmers and buyers have separate onboarding so each dashboard starts with the right tools.</p>
        <div className="role-grid">
          <Link className="role-choice" to="/register/farmer"><Sprout size={24} /> Farmer registration</Link>
          <Link className="role-choice" to="/register/buyer"><ShoppingBasket size={24} /> Buyer registration</Link>
        </div>
        <Link className="primary full" to="/signin">Already registered? Sign in</Link>
        <div className="upload-strip"><span>Socket.io live rooms</span><span>JWT auth</span><span>Role dashboards</span></div>
      </section>
    </main>
  );
}

function DashboardEntry({ t }) {
  const session = getSession();
  if (!session?.user) return <PrimaryDashboard t={t} />;
  return <Dashboard role={session.user.role} />;
}

function RoleRegistration({ role, setSession }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    district: "",
    village: "",
    businessName: "",
    primaryCrop: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isFarmer = role === "farmer";

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = {
        role,
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        location: { village: form.village, district: form.district, state: "Madhya Pradesh" },
      };
      let auth;
      try {
        auth = await apiRequest("/api/auth/signup", { method: "POST", body: JSON.stringify(payload) });
      } catch {
        auth = localRegister(payload);
      }
      saveSession(auth);
      setSession(auth);
      const socket = connectSocket(auth.token, auth.user.role);
      socket?.emit("auth:joinRole", { role: auth.user.role });

      if (!auth.offlineDemo) {
        if (isFarmer) {
          await apiRequest("/api/profile/me/profile", {
            method: "PUT",
            body: JSON.stringify({ primaryCrops: [form.primaryCrop || "Soybean"], preferredMandis: ["Indore"], bankVerified: false }),
          });
        } else {
          await apiRequest("/api/profile/me/profile", {
            method: "PUT",
            body: JSON.stringify({ businessName: form.businessName || form.name, procurementCrops: [form.primaryCrop || "Soybean"], monthlyCapacityQuintals: 1000 }),
          });
        }
      }

      navigate(`/dashboard/${role}`);
    } catch (registrationError) {
      setError(registrationError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page split-auth">
      <section className="auth-card">
        <span className="eyebrow">{isFarmer ? <Sprout size={16} /> : <ShoppingBasket size={16} />} {isFarmer ? "Farmer onboarding" : "Buyer onboarding"}</span>
        <h1>{isFarmer ? "Register as Farmer" : "Register as Buyer"}</h1>
        <p className="auth-muted">{isFarmer ? "Upload crops, receive buyer requests, and get escrow-protected payments." : "Discover verified crops, negotiate live, and manage escrow-backed procurement."}</p>
        <form className="auth-form-grid" onSubmit={submit}>
          {error && <div className="form-error">{error}</div>}
          <input required placeholder="Full name" value={form.name} onChange={update("name")} />
          <input required type="email" placeholder="Email address" value={form.email} onChange={update("email")} />
          <input required placeholder="Mobile number" value={form.phone} onChange={update("phone")} />
          <input required type="password" minLength="8" placeholder="Password" value={form.password} onChange={update("password")} />
          <input required placeholder="District" value={form.district} onChange={update("district")} />
          <input placeholder={isFarmer ? "Village" : "Business location"} value={form.village} onChange={update("village")} />
          {!isFarmer && <input required placeholder="Business name" value={form.businessName} onChange={update("businessName")} />}
          <input placeholder={isFarmer ? "Primary crop" : "Procurement crop"} value={form.primaryCrop} onChange={update("primaryCrop")} />
          <button className="primary full" type="submit" disabled={loading}>{loading ? "Creating account..." : "Create account and open dashboard"}</button>
        </form>
      </section>
      <section className="auth-side-panel">
        <h2>{isFarmer ? "Farmer live setup" : "Buyer live setup"}</h2>
        <div className="activity-row"><Bell size={20} /><b>Socket notifications</b><span>Joined after registration</span></div>
        <div className="activity-row"><MessageCircle size={20} /><b>Negotiation rooms</b><span>Ready for crop offers</span></div>
        <div className="activity-row"><LockKeyhole size={20} /><b>Escrow workflow</b><span>{isFarmer ? "Receive after delivery" : "Fund before pickup"}</span></div>
      </section>
    </main>
  );
}

function SignInPage({ setSession }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      let auth;
      try {
        auth = await apiRequest("/api/auth/signin", { method: "POST", body: JSON.stringify(form) });
      } catch {
        auth = localLogin(form);
      }
      saveSession(auth);
      setSession(auth);
      const socket = connectSocket(auth.token, auth.user.role);
      socket?.emit("auth:joinRole", { role: auth.user.role });
      navigate(`/dashboard/${auth.user.role}`);
    } catch (signInError) {
      setError(signInError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow"><LockKeyhole size={16} /> Secure sign in</span>
        <h1>Sign in</h1>
        <form className="auth-form-grid" onSubmit={submit}>
          {error && <div className="form-error">{error}</div>}
          <input required type="email" placeholder="Email address" value={form.email} onChange={update("email")} />
          <input required type="password" placeholder="Password" value={form.password} onChange={update("password")} />
          <button className="primary full" type="submit" disabled={loading}>{loading ? "Connecting..." : "Sign in and connect socket"}</button>
        </form>
        <div className="auth-links">
          <Link to="/register/farmer">Farmer registration</Link>
          <Link to="/register/buyer">Buyer registration</Link>
        </div>
      </section>
    </main>
  );
}

function AppRoutes() {
  const dashboardRole = useMemo(() => ({ farmer: "farmer", buyer: "buyer", provider: "provider", serviceProvider: "provider", finance: "finance" }), []);
  return (
    <Shell>
      {({ t, setSession }) => (
        <>
          <Routes>
            <Route path="/" element={<PrimaryDashboard t={t} />} />
            <Route path="/landing" element={<Landing t={t} />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/crop/:id" element={<CropDetails />} />
            <Route path="/dashboard" element={<DashboardEntry t={t} />} />
            <Route path="/dashboard/:role" element={<RoleDashboard roles={dashboardRole} />} />
            <Route path="/farmer/upload-crop" element={<UploadCropPage />} />
            <Route path="/negotiate" element={<Negotiation />} />
            <Route path="/chat" element={<Negotiation />} />
            <Route path="/warehouse" element={<WarehouseFinance />} />
            <Route path="/escrow" element={<Escrow />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/auth" element={<Auth setSession={setSession} />} />
            <Route path="/signin" element={<SignInPage setSession={setSession} />} />
            <Route path="/register/farmer" element={<RoleRegistration role="farmer" setSession={setSession} />} />
            <Route path="/register/buyer" element={<RoleRegistration role="buyer" setSession={setSession} />} />
          </Routes>
        </>
      )}
    </Shell>
  );
}

function RoleDashboard({ roles: roleMap }) {
  const { role } = useParams();
  const session = getSession();
  if (!session?.user) return <PrimaryDashboard t={copy.en} />;
  const requestedRole = roleMap[role] || session.user.role;
  const allowedRole = session.user.role === requestedRole || session.user.role === "admin" ? requestedRole : session.user.role;
  return <Dashboard role={allowedRole} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
