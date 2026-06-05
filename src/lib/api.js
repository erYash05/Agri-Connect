export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem("agriconnect_session") || "null");
  } catch {
    return null;
  }
}

export function saveSession(session) {
  localStorage.setItem("agriconnect_session", JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem("agriconnect_session");
}

function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem("agriconnect_demo_users") || "[]");
  } catch {
    return [];
  }
}

function saveLocalUsers(users) {
  localStorage.setItem("agriconnect_demo_users", JSON.stringify(users));
}

function makeDemoToken(user) {
  return `demo.${btoa(JSON.stringify({ id: user._id, role: user.role }))}.token`;
}

export function localRegister(payload) {
  const users = getLocalUsers();
  const existing = users.find((user) => user.email.toLowerCase() === payload.email.toLowerCase());
  if (existing) throw new Error("An account with that email already exists.");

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
  saveLocalUsers(users);

  return {
    user,
    token: makeDemoToken(user),
    refreshToken: `refresh-${user._id}`,
    offlineDemo: true,
  };
}

export function localLogin({ email, password }) {
  const userRecord = getLocalUsers().find((user) => user.email.toLowerCase() === email.toLowerCase() && user.password === password);
  if (!userRecord) throw new Error("No local demo account found. Register first or start the backend API.");
  const { password: _password, ...user } = userRecord;
  return {
    user,
    token: makeDemoToken(user),
    refreshToken: `refresh-${user._id}`,
    offlineDemo: true,
  };
}

export function getLocalCrops() {
  try {
    return JSON.parse(localStorage.getItem("agriconnect_demo_crops") || "[]");
  } catch {
    return [];
  }
}

export function localCreateCrop(payload) {
  const session = getSession();
  const crop = {
    _id: `local-crop-${Date.now()}`,
    farmer: session?.user || { name: "Demo Farmer" },
    commodity: payload.commodity,
    variety: payload.variety,
    quantityQuintal: Number(payload.quantityQuintal),
    grade: payload.grade,
    moisturePercent: Number(payload.moisturePercent),
    expectedPrice: Number(payload.expectedPrice),
    location: payload.location,
    harvestWindow: payload.harvestWindow,
    media: payload.media || [],
    status: "active",
    createdAt: new Date().toISOString(),
    offlineDemo: true,
  };
  const crops = [crop, ...getLocalCrops()];
  localStorage.setItem("agriconnect_demo_crops", JSON.stringify(crops));
  return crop;
}

export async function apiRequest(path, options = {}) {
  const session = getSession();
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
        ...options.headers,
      },
      credentials: "include",
    });
  } catch (error) {
    throw new Error("Backend API is not reachable. Using local demo mode is available from registration and login.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
