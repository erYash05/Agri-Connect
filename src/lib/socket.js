import { io } from "socket.io-client";
import { API_BASE } from "./api";

let socket;

export function connectSocket(token, role) {
  if (!token) return null;
  if (socket?.connected) return socket;

  socket = io(API_BASE || undefined, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 8,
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
}
