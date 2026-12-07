import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { API_BASE, activateDemoSession, apiRequest, clearSession, getSession, localLogin, localRegister, saveSession } from "../lib/api";
import { connectSocket, disconnectSocket } from "../lib/socket";
import { useNotifications } from "./NotificationContext";

const AuthContext = createContext(null);

export function AuthProvider({ session, setSession, children }) {
  const { addLiveNotification, pushToast } = useNotifications();
  const [liveStatus, setLiveStatus] = useState("connecting");

  const socketStatus = !session?.token ? "offline" : session.offlineDemo ? "demo" : liveStatus;

  useEffect(() => {
    if (!session?.token || session.offlineDemo) {
      return undefined;
    }

    const socket = connectSocket(session.token, session.user?.role);
    const onReady = () => setLiveStatus("live");
    const onDisconnect = () => setLiveStatus("reconnecting");
    const onError = () => setLiveStatus("reconnecting");
    const onNotif = (notification) => addLiveNotification(notification);

    socket?.on("socket:ready", onReady);
    socket?.on("connect", onReady);
    socket?.on("disconnect", onDisconnect);
    socket?.on("connect_error", onError);
    socket?.on("notification:new", onNotif);

    if (socket?.connected) {
      Promise.resolve().then(() => setLiveStatus("live"));
    }

    return () => {
      socket?.off("socket:ready", onReady);
      socket?.off("connect", onReady);
      socket?.off("disconnect", onDisconnect);
      socket?.off("connect_error", onError);
      socket?.off("notification:new", onNotif);
    };
  }, [session, addLiveNotification]);

  const signIn = useCallback(
    async ({ email, password }) => {
      const auth = await apiRequest("/api/auth/signin", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      saveSession(auth);
      setSession(auth);
      pushToast({ type: "success", title: "Signed in", body: `Welcome back, ${auth.user.name}` });
      return auth;
    },
    [setSession, pushToast]
  );

  const signUp = useCallback(
    async (payload, profilePayload) => {
      const auth = await apiRequest("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (profilePayload && ["farmer", "buyer", "serviceProvider"].includes(auth.user.role)) {
        try {
          await fetch(`${API_BASE}/api/profile/me/profile`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${auth.token}`,
            },
            credentials: "include",
            body: JSON.stringify(profilePayload),
          });
        } catch {
          // Profile can still be edited later from dashboard
        }
      }
      saveSession(auth);
      setSession(auth);
      pushToast({ type: "success", title: "Account created", body: `Welcome to AgriConnect, ${auth.user.name}` });
      return auth;
    },
    [setSession, pushToast]
  );

  const signUpOffline = useCallback(
    (payload) => {
      const auth = localRegister(payload);
      saveSession(auth);
      setSession(auth);
      pushToast({ type: "info", title: "Registered in Offline Mode", body: `Saved ${auth.user.name} (${auth.user.role}) locally.` });
      return auth;
    },
    [setSession, pushToast]
  );

  const signInOffline = useCallback(
    ({ email, password }) => {
      const auth = localLogin({ email, password });
      saveSession(auth);
      setSession(auth);
      pushToast({ type: "info", title: "Signed in (Offline Mode)", body: `Welcome back, ${auth.user.name}` });
      return auth;
    },
    [setSession, pushToast]
  );

  const enterDemoMode = useCallback(
    (role = "farmer", name) => {
      const demo = activateDemoSession(role, name);
      setSession(demo);
      pushToast({ type: "info", title: "Offline Demo Active", body: `Signed in as ${demo.user.name} (${demo.user.role})` });
      return demo;
    },
    [setSession, pushToast]
  );

  const signOut = useCallback(async () => {
    const current = getSession();
    if (current?.token && !current?.offlineDemo) {
      try {
        await apiRequest("/api/auth/signout", {
          method: "POST",
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
      } catch {
        // Always clear client session on signout
      }
    }
    disconnectSocket();
    clearSession();
    setSession(null);
    pushToast({ type: "info", title: "Signed out", body: "Your session has ended safely." });
  }, [setSession, pushToast]);

  return (
    <AuthContext.Provider value={{ session, socketStatus, signIn, signUp, signUpOffline, signInOffline, enterDemoMode, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
