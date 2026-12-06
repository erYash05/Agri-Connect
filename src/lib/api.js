function resolveApiBase() {
  const configured = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
  if (!configured) return "";
  if (typeof window !== "undefined") {
    try {
      const target = new URL(configured, window.location.origin);
      const isTargetLocal = target.hostname === "localhost" || target.hostname === "127.0.0.1";
      const isPageLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      if (isTargetLocal && (!isPageLocal || target.port !== window.location.port)) {
        return "";
      }
    } catch {
      return "";
    }
  }
  return configured;
}

export const API_BASE = resolveApiBase();

const SESSION_KEY = "agriconnect_session";
const DEMO_USERS_KEY = "agriconnect_demo_users";
const DEMO_CROPS_KEY = "agriconnect_demo_crops";
const DEMO_BIDS_KEY = "agriconnect_demo_bids";
const DEMO_ORDERS_KEY = "agriconnect_demo_orders";
const DEMO_RECEIPTS_KEY = "agriconnect_demo_receipts";
const DEMO_FINANCING_KEY = "agriconnect_demo_financing";
const DEMO_DISPUTES_KEY = "agriconnect_demo_disputes";
const DEMO_CHATS_KEY = "agriconnect_demo_chats";
const DEMO_CONNECTIONS_KEY = "agriconnect_demo_connections";

export const DEFAULT_CROP_IMAGE =
  "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80";

export const DEMO_CROPS_SEED = [
  {
    _id: "demo-soybean-a1",
    commodity: "Soybean",
    variety: "JS-9560",
    farmer: { _id: "demo-farmer-1", name: "Ramesh Patel", trustScore: 92, location: { district: "Indore" } },
    location: { village: "Sanwer", district: "Indore", state: "Madhya Pradesh" },
    quantityQuintal: 72,
    grade: "A",
    moisturePercent: 9.8,
    expectedPrice: 4725,
    harvestWindow: { from: "2026-05-28", to: "2026-06-04" },
    status: "active",
    media: [{ url: "https://images.unsplash.com/photo-1602511791447-4d421e705a0c?auto=format&fit=crop&w=1200&q=80", type: "image" }],
    offlineDemo: true,
  },
  {
    _id: "demo-wheat-a2",
    commodity: "Wheat",
    variety: "Sharbati",
    farmer: { _id: "demo-farmer-2", name: "Meena Dhakad", trustScore: 96, location: { district: "Sehore" } },
    location: { village: "Ashta", district: "Sehore", state: "Madhya Pradesh" },
    quantityQuintal: 110,
    grade: "Premium",
    moisturePercent: 10.5,
    expectedPrice: 2575,
    harvestWindow: { from: "2026-05-25", to: "2026-06-02" },
    status: "active",
    media: [{ url: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80", type: "image" }],
    offlineDemo: true,
  },
  {
    _id: "demo-gram-a3",
    commodity: "Gram",
    variety: "Desi",
    farmer: { _id: "demo-farmer-3", name: "Iqbal Khan", trustScore: 88, location: { district: "Dewas" } },
    location: { village: "Sonkatch", district: "Dewas", state: "Madhya Pradesh" },
    quantityQuintal: 48,
    grade: "A",
    moisturePercent: 8.9,
    expectedPrice: 6230,
    harvestWindow: { from: "2026-06-01", to: "2026-06-08" },
    status: "active",
    media: [{ url: "https://images.unsplash.com/photo-1621955964441-c173e01c135b?auto=format&fit=crop&w=1200&q=80", type: "image" }],
    offlineDemo: true,
  },
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getSession() {
  return readJson(SESSION_KEY, null);
}

export function saveSession(session) {
  writeJson(SESSION_KEY, session);
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function makeDemoToken(user) {
  return `demo.${btoa(JSON.stringify({ id: user._id, role: user.role }))}.token`;
}

export function activateDemoSession(role = "farmer", customName) {
  const normalizedRole =
    role === "provider" ? "serviceProvider" : role === "warehouse" ? "warehousePartner" : role === "finance" ? "financePartner" : role;
  const user = {
    _id: `demo-${normalizedRole}-1`,
    role: normalizedRole,
    name: customName || `Demo ${normalizedRole}`,
    email: `${normalizedRole}@demo.agriconnect`,
    phone: "9876543210",
    location: { village: "Sanwer", district: "Indore", state: "Madhya Pradesh" },
    trustScore: 90,
  };
  const session = {
    user,
    token: makeDemoToken(user),
    refreshToken: `refresh-${user._id}`,
    offlineDemo: true,
  };
  saveSession(session);
  return session;
}

export function localRegister(payload) {
  const users = readJson(DEMO_USERS_KEY, []);
  const existing = users.find((u) => u.email.toLowerCase() === String(payload.email || "").toLowerCase());
  if (existing) throw new Error("An account with that email already exists in demo storage.");

  const user = {
    _id: `local-${Date.now()}`,
    role: payload.role,
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    location: payload.location,
    trustScore: payload.role === "farmer" ? 82 : 76,
  };
  users.push({ ...user, password: payload.password });
  writeJson(DEMO_USERS_KEY, users);

  return {
    user,
    token: makeDemoToken(user),
    refreshToken: `refresh-${user._id}`,
    offlineDemo: true,
  };
}

export function localLogin({ email, password }) {
  const userRecord = readJson(DEMO_USERS_KEY, []).find(
    (u) => u.email.toLowerCase() === String(email || "").toLowerCase() && u.password === password
  );
  if (!userRecord) throw new Error("No local demo account found for that email and password.");
  const { password: _pw, ...user } = userRecord;
  return {
    user,
    token: makeDemoToken(user),
    refreshToken: `refresh-${user._id}`,
    offlineDemo: true,
  };
}

export function getLocalCrops() {
  const stored = readJson(DEMO_CROPS_KEY, null);
  if (!stored) {
    writeJson(DEMO_CROPS_KEY, DEMO_CROPS_SEED);
    return DEMO_CROPS_SEED;
  }
  return stored;
}

export function localCreateCrop(payload) {
  const session = getSession();
  const crop = {
    _id: `local-crop-${Date.now()}`,
    farmer: session?.user || { _id: "demo-farmer-1", name: "Demo Farmer", trustScore: 85 },
    commodity: payload.commodity,
    variety: payload.variety,
    quantityQuintal: Number(payload.quantityQuintal),
    grade: payload.grade || "A",
    moisturePercent: Number(payload.moisturePercent ?? 10),
    expectedPrice: Number(payload.expectedPrice),
    location: payload.location,
    harvestWindow: payload.harvestWindow,
    media: payload.media?.length ? payload.media : [{ url: DEFAULT_CROP_IMAGE, type: "image" }],
    status: "active",
    createdAt: new Date().toISOString(),
    offlineDemo: true,
  };
  const crops = [crop, ...getLocalCrops()];
  writeJson(DEMO_CROPS_KEY, crops);
  return crop;
}

export function getLocalConnections() {
  return readJson(DEMO_CONNECTIONS_KEY, []);
}

export function localCreateConnection(crop, message) {
  const session = getSession();
  const buyerId = session?.user?._id || "demo-buyer-1";
  const roomId = `crop:${crop._id || crop.id}:buyer:${buyerId}`;
  const reqObj = {
    _id: `conn-${Date.now()}`,
    cropListing: crop,
    buyer: session?.user,
    farmer: crop.farmer,
    message,
    status: "pending",
    roomId,
    createdAt: new Date().toISOString(),
  };
  const list = [reqObj, ...getLocalConnections().filter((c) => c.roomId !== roomId)];
  writeJson(DEMO_CONNECTIONS_KEY, list);
  return reqObj;
}

export function getLocalBids(cropListingId) {
  const list = readJson(DEMO_BIDS_KEY, []);
  return cropListingId ? list.filter((b) => (b.cropListing?._id || b.cropListing) === cropListingId) : list;
}

export function localCreateBid(payload) {
  const session = getSession();
  const bid = {
    _id: `bid-${Date.now()}`,
    cropListing: payload.cropListing,
    farmer: payload.farmer,
    buyer: session?.user || { _id: "demo-buyer-1", name: "Demo Buyer" },
    pricePerQuintal: Number(payload.pricePerQuintal),
    quantityQuintal: Number(payload.quantityQuintal),
    message: payload.message,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  const list = [bid, ...getLocalBids()];
  writeJson(DEMO_BIDS_KEY, list);
  return bid;
}

export function localAcceptBid(bidId) {
  const bids = getLocalBids();
  const bid = bids.find((b) => b._id === bidId);
  if (!bid) throw new Error("Bid not found");
  bid.status = "accepted";
  writeJson(DEMO_BIDS_KEY, bids);
  const order = localCreateOrder({
    cropListing: bid.cropListing,
    farmer: bid.farmer,
    buyer: bid.buyer,
    quantityQuintal: bid.quantityQuintal,
    pricePerQuintal: bid.pricePerQuintal,
  });
  return order;
}

export function getLocalOrders() {
  const stored = readJson(DEMO_ORDERS_KEY, null);
  if (stored) return stored;
  const seed = [
    {
      _id: "demo-order-1",
      orderNo: "AGR-DEMO-0525",
      cropListing: DEMO_CROPS_SEED[0],
      farmer: { _id: "demo-farmer-1", name: "Ramesh Patel" },
      buyer: { _id: "demo-buyer-1", name: "Narmada Foods Pvt Ltd" },
      quantityQuintal: 72,
      pricePerQuintal: 4760,
      totalAmount: 342720,
      status: "escrow_funded",
      escrowStatus: "funded",
      delivery: {
        trackingEvents: [
          { label: "Order created from accepted bid", at: new Date(Date.now() - 86400000).toISOString(), location: "Indore" },
          { label: "Buyer deposit held in escrow", at: new Date(Date.now() - 43200000).toISOString(), location: "Escrow Vault" },
        ],
      },
      createdAt: new Date().toISOString(),
    },
  ];
  writeJson(DEMO_ORDERS_KEY, seed);
  return seed;
}

export function localCreateOrder(payload) {
  const quantityQuintal = Number(payload.quantityQuintal || 50);
  const pricePerQuintal = Number(payload.pricePerQuintal || 4700);
  const order = {
    _id: `order-${Date.now()}`,
    orderNo: `AGR-${Date.now().toString(36).toUpperCase()}`,
    cropListing: payload.cropListing,
    farmer: payload.farmer,
    buyer: payload.buyer,
    quantityQuintal,
    pricePerQuintal,
    totalAmount: quantityQuintal * pricePerQuintal,
    status: "created",
    escrowStatus: "not_funded",
    delivery: { trackingEvents: [{ label: "Order created", at: new Date().toISOString(), location: "Marketplace" }] },
    createdAt: new Date().toISOString(),
  };
  writeJson(DEMO_ORDERS_KEY, [order, ...getLocalOrders()]);
  return order;
}

export function localUpdateOrderStatus(orderId, status, trackingLabel) {
  const orders = getLocalOrders();
  const idx = orders.findIndex((o) => o._id === orderId);
  if (idx === -1) throw new Error("Order not found");
  orders[idx].status = status;
  if (status === "escrow_funded") orders[idx].escrowStatus = "funded";
  if (status === "completed") orders[idx].escrowStatus = "released";
  if (status === "cancelled") orders[idx].escrowStatus = "refunded";
  if (trackingLabel) {
    orders[idx].delivery = orders[idx].delivery || { trackingEvents: [] };
    orders[idx].delivery.trackingEvents.push({ label: trackingLabel, at: new Date().toISOString(), location: "Live update" });
  }
  writeJson(DEMO_ORDERS_KEY, orders);
  return orders[idx];
}

export function getLocalDisputes() {
  return readJson(DEMO_DISPUTES_KEY, []);
}

export function localCreateDispute(payload) {
  const session = getSession();
  const dispute = {
    _id: `disp-${Date.now()}`,
    order: { _id: payload.order, orderNo: payload.orderNo || payload.order },
    raisedBy: session?.user || { name: "Demo User" },
    reason: payload.reason,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  writeJson(DEMO_DISPUTES_KEY, [dispute, ...getLocalDisputes()]);
  localUpdateOrderStatus(payload.order, "disputed", `Dispute raised: ${payload.reason}`);
  return dispute;
}

export function getLocalReceipts() {
  const stored = readJson(DEMO_RECEIPTS_KEY, null);
  if (stored) return stored;
  const seed = [
    {
      _id: "demo-wrs-1",
      receiptNo: "WRS-DEMO-0525",
      commodity: "Soybean",
      quantityQuintal: 72,
      grade: "A",
      marketValue: 344160,
      storageCharges: 4200,
      storageStart: new Date(Date.now() - 10 * 86400000).toISOString(),
      storageEnd: new Date(Date.now() + 50 * 86400000).toISOString(),
      financingEligibility: { eligible: true, maxAmount: 240912, lender: "Agri Finance Partner", status: "eligible" },
    },
  ];
  writeJson(DEMO_RECEIPTS_KEY, seed);
  return seed;
}

export function localCreateReceipt(payload) {
  const session = getSession();
  const marketValue = Number(payload.marketValue || 0);
  const receipt = {
    _id: `wrs-${Date.now()}`,
    receiptNo: `WRS-${Date.now().toString(36).toUpperCase()}`,
    farmer: session?.user,
    commodity: payload.commodity,
    quantityQuintal: Number(payload.quantityQuintal || 0),
    grade: payload.grade || "A",
    storageStart: payload.storageStart || new Date().toISOString(),
    storageEnd: payload.storageEnd,
    storageCharges: Number(payload.storageCharges || 0),
    marketValue,
    financingEligibility: {
      eligible: marketValue >= 50000,
      maxAmount: Math.round(marketValue * 0.7),
      lender: "Agri Finance Partner",
      status: "eligible",
    },
  };
  writeJson(DEMO_RECEIPTS_KEY, [receipt, ...getLocalReceipts()]);
  return receipt;
}

export function getLocalFinancingRequests() {
  return readJson(DEMO_FINANCING_KEY, []);
}

export function localCreateFinancingRequest(payload) {
  const receipts = getLocalReceipts();
  const receipt = receipts.find((r) => r._id === payload.receipt);
  const eligibleAmount = receipt?.financingEligibility?.maxAmount || 0;
  const requestedAmount = Number(payload.requestedAmount || 0);
  const reqObj = {
    _id: `fin-${Date.now()}`,
    receipt: receipt || { receiptNo: payload.receipt },
    requestedAmount,
    eligibleAmount,
    status: requestedAmount <= eligibleAmount ? "approved" : "requested",
    createdAt: new Date().toISOString(),
  };
  writeJson(DEMO_FINANCING_KEY, [reqObj, ...getLocalFinancingRequests()]);
  return reqObj;
}

export function getLocalChat(roomId) {
  const chats = readJson(DEMO_CHATS_KEY, {});
  return chats[roomId] || { roomId, messages: [] };
}

export function localSendMessage(roomId, text, attachments = []) {
  const session = getSession();
  const chats = readJson(DEMO_CHATS_KEY, {});
  const chat = chats[roomId] || { roomId, messages: [] };
  const msg = {
    _id: `msg-${Date.now()}`,
    sender: session?.user || { _id: "demo-user", name: "You", role: session?.user?.role || "buyer" },
    text,
    attachments,
    createdAt: new Date().toISOString(),
  };
  chat.messages.push(msg);
  chats[roomId] = chat;
  writeJson(DEMO_CHATS_KEY, chats);
  return msg;
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

let refreshPromise = null;

async function attemptTokenRefresh(session) {
  if (!session?.refreshToken || session?.offlineDemo) return null;
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        const updated = { ...session, token: data.token, user: { ...session.user, ...data.user } };
        saveSession(updated);
        return updated;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}, internalRetry = false) {
  const session = getSession();
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(session?.token && !session?.offlineDemo ? { Authorization: `Bearer ${session.token}` } : {}),
        ...options.headers,
      },
      credentials: "include",
    });
  } catch {
    const err = new Error("Unable to reach the AgriConnect server. Check your connection or try Offline Demo.");
    err.status = 0;
    err.isNetworkError = true;
    throw err;
  }

  if (
    response.status === 401 &&
    !internalRetry &&
    session?.refreshToken &&
    !session?.offlineDemo &&
    !path.startsWith("/api/auth/")
  ) {
    const refreshed = await attemptTokenRefresh(session);
    if (refreshed?.token) {
      return apiRequest(path, options, true);
    }
    clearSession();
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.isDbOffline = response.status === 503;
    throw err;
  }
  return data;
}
