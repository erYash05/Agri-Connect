import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bell, Languages, Leaf, LogOut, Menu, Moon, Sun, WifiOff, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { usePreferences } from "../context/PreferencesContext";
import { ToastContainer } from "./Common";

export function Layout({ children }) {
  const navigate = useNavigate();
  const { dark, lowData, lang, t, toggleDark, toggleLowData, toggleLang } = usePreferences();
  const { session, signOut } = useAuth();
  const { notifications, unreadCount, markRead } = useNotifications();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    setNotifOpen(false);
    await signOut();
    navigate("/signin");
  };

  return (
    <div className={`app-shell ${dark ? "dark" : ""} ${lowData ? "low-data" : ""}`}>
      <header className="topbar">
        <Link className="brand" to="/" onClick={closeMenu}>
          <span className="brand-mark">
            <Leaf size={22} />
          </span>
          <span>{t.app}</span>
        </Link>

        <nav className={`nav ${menuOpen ? "open" : ""}`}>
          {session?.user ? (
            <>
              <NavLink to={`/dashboard/${session.user.role}`} onClick={closeMenu}>
                {t.dashboard}
              </NavLink>
              {session.user.role === "farmer" && (
                <>
                  <NavLink to="/farmer/upload-crop" onClick={closeMenu}>
                    {t.uploadCrop}
                  </NavLink>
                  <NavLink to="/marketplace" onClick={closeMenu}>
                    {t.marketplace}
                  </NavLink>
                  <NavLink to="/negotiate" onClick={closeMenu}>
                    {t.negotiate}
                  </NavLink>
                  <NavLink to="/warehouse" onClick={closeMenu}>
                    {t.wrs}
                  </NavLink>
                  <NavLink to="/escrow" onClick={closeMenu}>
                    {t.escrow}
                  </NavLink>
                </>
              )}
              {session.user.role === "buyer" && (
                <>
                  <NavLink to="/marketplace" onClick={closeMenu}>
                    {t.marketplace}
                  </NavLink>
                  <NavLink to="/negotiate" onClick={closeMenu}>
                    {t.negotiate}
                  </NavLink>
                  <NavLink to="/escrow" onClick={closeMenu}>
                    {t.escrow}
                  </NavLink>
                </>
              )}
              {session.user.role === "serviceProvider" && (
                <NavLink to="/escrow" onClick={closeMenu}>
                  Deliveries & Escrow
                </NavLink>
              )}
              {(session.user.role === "warehousePartner" || session.user.role === "financePartner") && (
                <NavLink to="/warehouse" onClick={closeMenu}>
                  {t.wrs}
                </NavLink>
              )}
              {session.user.role === "admin" && (
                <>
                  <NavLink to="/admin" onClick={closeMenu}>
                    {t.admin}
                  </NavLink>
                  <NavLink to="/marketplace" onClick={closeMenu}>
                    {t.marketplace}
                  </NavLink>
                  <NavLink to="/warehouse" onClick={closeMenu}>
                    {t.wrs}
                  </NavLink>
                  <NavLink to="/escrow" onClick={closeMenu}>
                    {t.escrow}
                  </NavLink>
                </>
              )}
              <button type="button" className="nav-mobile-action" onClick={handleLogout}>
                <LogOut size={16} /> {t.logout} ({session.user.name})
              </button>
            </>
          ) : (
            <>
              <NavLink to="/marketplace" onClick={closeMenu}>
                {t.marketplace}
              </NavLink>
              <NavLink to="/auth" onClick={closeMenu}>
                {t.register}
              </NavLink>
              <NavLink to="/signin" onClick={closeMenu}>
                {t.signIn}
              </NavLink>
            </>
          )}
        </nav>

        <div className="top-actions">
          <button
            type="button"
            className="icon-button"
            onClick={toggleLang}
            aria-label="Toggle language"
            title={lang === "en" ? "Switch to Hindi" : "Switch to English"}
          >
            <Languages size={18} />
          </button>
          <button
            type="button"
            className={`icon-button ${lowData ? "active-toggle" : ""}`}
            onClick={toggleLowData}
            aria-label={t.lowData}
            title={t.lowData}
          >
            <WifiOff size={18} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={toggleDark}
            aria-label={dark ? t.lightMode : t.darkMode}
            title={dark ? t.lightMode : t.darkMode}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {session?.user && (
            <div className="notif-wrapper">
              <button
                type="button"
                className="icon-button notif-btn"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={t.notifications}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>
              {notifOpen && (
                <div className="notif-dropdown">
                  <div className="notif-head">
                    <b>{t.notifications}</b>
                    <button type="button" className="secondary small" onClick={() => setNotifOpen(false)}>
                      <X size={14} />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="empty-state">{t.noNotifications}</div>
                  ) : (
                    notifications.slice(0, 6).map((item) => (
                      <button
                        type="button"
                        key={item._id || item.createdAt}
                        className={`notif-item ${item.readAt ? "read" : "unread"}`}
                        onClick={() => markRead(item._id)}
                      >
                        <b>{item.title}</b>
                        <span>{item.body}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {session?.user ? (
            <>
              <Link className="secondary small desktop-only" to={`/dashboard/${session.user.role}`}>
                {session.user.name} · {session.user.role}
              </Link>
              <button type="button" className="primary small desktop-only" onClick={handleLogout}>
                {t.logout}
              </button>
            </>
          ) : (
            <Link className="primary small desktop-only" to="/signin">
              {t.login}
            </Link>
          )}

          <button type="button" className="icon-button menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {session?.offlineDemo && (
        <div className="demo-banner">
          <span>{t.offlineBanner}</span>
          <button type="button" className="secondary small" onClick={handleLogout}>
            Exit Demo
          </button>
        </div>
      )}

      {children}
      <ToastContainer />
    </div>
  );
}
