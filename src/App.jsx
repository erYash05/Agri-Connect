import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import { getSession } from "./lib/api";
import { AdminDashboard } from "./pages/AdminDashboard";
import { Auth, RoleRegistration, SignInPage } from "./pages/AuthPages";
import { CropDetails } from "./pages/CropDetails";
import { DashboardEntry, RoleDashboard } from "./pages/Dashboards";
import { Escrow } from "./pages/Escrow";
import { Landing } from "./pages/Landing";
import { Marketplace } from "./pages/Marketplace";
import { Negotiation } from "./pages/Negotiation";
import { NotFound } from "./pages/NotFound";
import { PrimaryDashboard } from "./pages/PrimaryDashboard";
import { UploadCropPage } from "./pages/UploadCropPage";
import { WarehouseFinance } from "./pages/WarehouseFinance";
import "./App.css";

function AppShellRouter() {
  const [session, setSession] = useState(() => getSession());

  return (
    <PreferencesProvider>
      <NotificationProvider session={session}>
        <AuthProvider session={session} setSession={setSession}>
          <Layout>
            <Routes>
              <Route path="/" element={<PrimaryDashboard />} />
              <Route path="/landing" element={<Landing />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/crop/:id" element={<CropDetails />} />
              <Route path="/dashboard" element={<DashboardEntry />} />
              <Route path="/dashboard/:role" element={<RoleDashboard />} />
              <Route
                path="/farmer/upload-crop"
                element={
                  <ProtectedRoute roles={["farmer"]}>
                    <UploadCropPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/negotiate" element={<Negotiation />} />
              <Route path="/negotiate/:roomId" element={<Negotiation />} />
              <Route path="/chat" element={<Negotiation />} />
              <Route path="/warehouse" element={<WarehouseFinance />} />
              <Route path="/escrow" element={<Escrow />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="/auth" element={<Auth />} />
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/register/:role" element={<RoleRegistration />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Layout>
        </AuthProvider>
      </NotificationProvider>
    </PreferencesProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShellRouter />
    </BrowserRouter>
  );
}
