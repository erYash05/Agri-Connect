import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

const NotificationContext = createContext(null);

export function NotificationProvider({ session, children }) {
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry = { id, type: toast.type || "info", title: toast.title || "AgriConnect", body: toast.body || "" };
      setToasts((prev) => [entry, ...prev].slice(0, 4));
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const loadNotifications = useCallback(async () => {
    if (!session?.token || session?.offlineDemo) {
      setNotifications([]);
      return;
    }
    try {
      const list = await apiRequest("/api/engagement/notifications");
      if (Array.isArray(list)) setNotifications(list);
    } catch {
      // Keep existing notifications if DB is offline
    }
  }, [session]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadNotifications();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadNotifications]);

  const addLiveNotification = useCallback(
    (notification) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 50));
      pushToast({
        type: "info",
        title: notification.title || "New update",
        body: notification.body || "You have a new marketplace alert.",
      });
    },
    [pushToast]
  );

  const markRead = useCallback(
    async (notificationId) => {
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, readAt: new Date().toISOString() } : n))
      );
      if (session?.token && !session?.offlineDemo && notificationId) {
        try {
          await apiRequest(`/api/engagement/notifications/${notificationId}/read`, { method: "PATCH" });
        } catch {
          // Non-fatal
        }
      }
    },
    [session?.token, session?.offlineDemo]
  );

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, toasts, pushToast, dismissToast, addLiveNotification, markRead, reloadNotifications: loadNotifications }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationProvider");
  return ctx;
}
