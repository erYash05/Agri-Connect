import { io } from "socket.io-client";
import { API_BASE } from "./api";

let socket = null;
let activeToken = null;

export function connectSocket(token, role) {
  if (!token) return null;
  if (socket && activeToken === token) {
    if (!socket.connected && socket.disconnected) {
      socket.connect();
    }
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  activeToken = token;
  socket = io(API_BASE || undefined, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 12,
    reconnectionDelay: 800,
  });

  socket.on("connect", () => {
    if (role) socket.emit("auth:joinRole", { role });
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) socket.disconnect();
  socket = null;
  activeToken = null;
}
