import { useState } from "react";
import { Bell, Building2, Globe2, LockKeyhole, MessageCircle, ShoppingBasket, Sprout, Truck, Warehouse } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";

const ROLE_OPTIONS = [
  { key: "farmer", label: "Farmer registration", icon: Sprout },
  { key: "buyer", label: "Buyer registration", icon: ShoppingBasket },
  { key: "serviceProvider", label: "Service Provider", icon: Truck },
  { key: "warehousePartner", label: "Warehouse Partner", icon: Warehouse },
  { key: "financePartner", label: "Finance Partner", icon: Building2 },
];

export function Auth() {
  const { enterDemoMode } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();

  const launchDemo = (role) => {
    enterDemoMode(role);
    navigate(`/dashboard/${role}`);
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">
          <Globe2 size={16} /> Hindi + English onboarding
        </span>
        <h1>Choose your registration</h1>
        <p className="auth-muted">
          Farmers, buyers, logistics/quality providers, warehouse partners, and finance lenders each get dedicated tools.
        </p>
        <div className="role-grid">
          {ROLE_OPTIONS.map((item) => {
            const RoleIcon = item.icon;
            return (
              <Link className="role-choice" key={item.key} to={`/register/${item.key}`}>
                <RoleIcon size={22} /> {item.label}
              </Link>
            );
          })}
        </div>
        <Link className="primary full" to="/signin">
          Already registered? Sign in
        </Link>
        <div className="demo-box">
          <p className="auth-muted">No live database running? Launch explicit offline demo mode:</p>
          <div className="card-actions">
            <button type="button" className="secondary small" onClick={() => launchDemo("farmer")}>
              {t.offlineDemo} (Farmer)
            </button>
            <button type="button" className="secondary small" onClick={() => launchDemo("buyer")}>
              {t.offlineDemo} (Buyer)
            </button>
            <button type="button" className="secondary small" onClick={() => launchDemo("serviceProvider")}>
              {t.offlineDemo} (Provider)
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

export function RoleRegistration() {
  const { role: paramRole } = useParams();
  const role =
    paramRole === "provider"
      ? "serviceProvider"
      : paramRole === "warehouse"
        ? "warehousePartner"
        : paramRole === "finance"
          ? "financePartner"
          : paramRole || "farmer";

  const navigate = useNavigate();
  const { signUp, signUpOffline, enterDemoMode } = useAuth();
  const { t } = usePreferences();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    district: "",
    village: "",
    businessName: "",
    primaryCrop: "",
    services: "logistics",
  });
  const [error, setError] = useState("");
  const [isDbOffline, setIsDbOffline] = useState(false);
  const [loading, setLoading] = useState(false);

  const isFarmer = role === "farmer";
  const isBuyer = role === "buyer";
  const isProvider = role === "serviceProvider";

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const buildPayload = () => ({
    role,
    name: form.name,
    email: form.email,
    phone: form.phone,
    password: form.password,
    location: { village: form.village, district: form.district, state: "Madhya Pradesh" },
  });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setIsDbOffline(false);
    setLoading(true);
    try {
      const payload = buildPayload();
      let profilePayload = null;
      if (isFarmer) {
        profilePayload = { primaryCrops: [form.primaryCrop || "Soybean"], preferredMandis: ["Indore"], bankVerified: false };
      } else if (isBuyer) {
        profilePayload = {
          businessName: form.businessName || form.name,
          procurementCrops: [form.primaryCrop || "Soybean"],
          monthlyCapacityQuintals: 1000,
        };
      } else if (isProvider) {
        profilePayload = {
          services: [form.services || "logistics"],
          operatingDistricts: [form.district || "Indore"],
        };
      }
      const auth = await signUp(payload, profilePayload);
      navigate(`/dashboard/${auth.user.role}`);
    } catch (registrationError) {
      setError(registrationError.message || "Registration failed.");
      setIsDbOffline(Boolean(registrationError.isDbOffline || registrationError.isNetworkError));
    } finally {
      setLoading(false);
    }
  };

  const registerOffline = () => {
    setError("");
    try {
      const auth = signUpOffline(buildPayload());
      navigate(`/dashboard/${auth.user.role}`);
    } catch (offlineError) {
      setError(offlineError.message || "Unable to save offline account.");
    }
  };

  return (
    <main className="auth-page split-auth">
      <section className="auth-card">
        <span className="eyebrow">
          {isFarmer ? <Sprout size={16} /> : isBuyer ? <ShoppingBasket size={16} /> : <Truck size={16} />} {role} onboarding
        </span>
        <h1>Register as {role}</h1>
        <p className="auth-muted">Create your verified AgriConnect account.</p>
        <form className="auth-form-grid" onSubmit={submit}>
          {error && (
            <div className="form-error">
              <div>{error}</div>
              {isDbOffline && (
                <div className="card-actions" style={{ marginTop: 8 }}>
                  <button type="button" className="primary small" onClick={registerOffline}>
                    Save & Register Offline
                  </button>
                  <button
                    type="button"
                    className="secondary small"
                    onClick={() => {
                      enterDemoMode(role, form.name || undefined);
                      navigate(`/dashboard/${role}`);
                    }}
                  >
                    {t.offlineDemo}
                  </button>
                </div>
              )}
            </div>
          )}
          <input required placeholder="Full name" value={form.name} onChange={update("name")} />
          <input required type="email" placeholder="Email address" value={form.email} onChange={update("email")} />
          <input required placeholder="Mobile number" value={form.phone} onChange={update("phone")} />
          <input required type="password" minLength={8} placeholder="Password (min 8 characters)" value={form.password} onChange={update("password")} />
          <input required placeholder="District" value={form.district} onChange={update("district")} />
          <input placeholder={isFarmer ? "Village" : "Business / branch location"} value={form.village} onChange={update("village")} />
          {(isBuyer || role === "warehousePartner" || role === "financePartner") && (
            <input required placeholder="Organization / business name" value={form.businessName} onChange={update("businessName")} />
          )}
          {(isFarmer || isBuyer) && (
            <input placeholder={isFarmer ? "Primary crop" : "Procurement crop"} value={form.primaryCrop} onChange={update("primaryCrop")} />
          )}
          {isProvider && (
            <select className="select-input" value={form.services} onChange={update("services")}>
              <option value="logistics">Logistics & Transport</option>
              <option value="quality_agent">Quality Verification Agent</option>
              <option value="collection_center">Collection Center</option>
              <option value="onboarding_facilitator">Onboarding Facilitator</option>
            </select>
          )}
          <button className="primary full" type="submit" disabled={loading}>
            {loading ? "Creating account..." : "Create account and open dashboard"}
          </button>
        </form>
      </section>
      <section className="auth-side-panel">
        <h2>{role} live setup</h2>
        <div className="activity-row">
          <Bell size={20} />
          <div>
            <b>Socket notifications</b>
            <span>Joined after registration</span>
          </div>
        </div>
        <div className="activity-row">
          <MessageCircle size={20} />
          <div>
            <b>Negotiation rooms</b>
            <span>Ready for crop offers</span>
          </div>
        </div>
        <div className="activity-row">
          <LockKeyhole size={20} />
          <div>
            <b>Escrow workflow</b>
            <span>Verified trade protection</span>
          </div>
        </div>
      </section>
    </main>
  );
}

export function SignInPage() {
  const navigate = useNavigate();
  const { signIn, signInOffline, enterDemoMode } = useAuth();
  const { t } = usePreferences();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [isDbOffline, setIsDbOffline] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setIsDbOffline(false);
    try {
      const auth = await signIn(form);
      navigate(`/dashboard/${auth.user.role}`);
    } catch (signInError) {
      setError(signInError.message || "Sign in failed.");
      setIsDbOffline(Boolean(signInError.isDbOffline || signInError.isNetworkError));
    } finally {
      setLoading(false);
    }
  };

  const loginOfflineAccount = () => {
    setError("");
    try {
      const auth = signInOffline(form);
      navigate(`/dashboard/${auth.user.role}`);
    } catch (offlineError) {
      setError(offlineError.message || "No offline account matched.");
    }
  };

  const launchDemo = (role) => {
    enterDemoMode(role);
    navigate(`/dashboard/${role}`);
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">
          <LockKeyhole size={16} /> Secure sign in
        </span>
        <h1>{t.signIn}</h1>
        <form className="auth-form-grid" onSubmit={submit}>
          {error && (
            <div className="form-error">
              <div>{error}</div>
              {isDbOffline && (
                <div className="card-actions" style={{ marginTop: 8 }}>
                  <button type="button" className="primary small" onClick={loginOfflineAccount}>
                    Sign in with Offline Account
                  </button>
                  <button type="button" className="secondary small" onClick={() => launchDemo("farmer")}>
                    {t.offlineDemo} (Farmer)
                  </button>
                  <button type="button" className="secondary small" onClick={() => launchDemo("buyer")}>
                    {t.offlineDemo} (Buyer)
                  </button>
                </div>
              )}
            </div>
          )}
          <input required type="email" placeholder="Email address" value={form.email} onChange={update("email")} />
          <input required type="password" placeholder="Password" value={form.password} onChange={update("password")} />
          <button className="primary full" type="submit" disabled={loading}>
            {loading ? "Connecting..." : "Sign in and connect socket"}
          </button>
        </form>
        <div className="demo-box">
          <p className="auth-muted">Explore offline without a database:</p>
          <div className="card-actions">
            <button type="button" className="secondary small" onClick={() => launchDemo("farmer")}>
              Demo Farmer
            </button>
            <button type="button" className="secondary small" onClick={() => launchDemo("buyer")}>
              Demo Buyer
            </button>
            <button type="button" className="secondary small" onClick={() => launchDemo("warehousePartner")}>
              Demo Warehouse
            </button>
          </div>
        </div>
        <div className="auth-links">
          <Link to="/register/farmer">Farmer registration</Link>
          <Link to="/register/buyer">Buyer registration</Link>
          <Link to="/auth">All roles</Link>
        </div>
      </section>
    </main>
  );
}
