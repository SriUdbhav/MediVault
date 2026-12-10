
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  UserRound,
  Mail,
  AtSign,
  Languages,
  Save,
  ArrowLeft,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  LogOut,
  Sun,
  Moon,
  Coffee,
  Palette,
  Settings2,
  ChevronRight,
} from "lucide-react";

import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import "./MobileProfile.css";

const languageNames = {
  en: "English",
  te: "Telugu",
  hi: "Hindi",
};

export default function MobileProfile() {
  const navigate = useNavigate();
  const { logout, updateUser } = useAuth();
  const { theme, setTheme } = useOutletContext();

  const [form, setForm] = useState({
    fullName: "",
    preferredLanguage: "en",
  });

  const [account, setAccount] = useState({
    username: "",
    email: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const response = await api.get("/profile");

        if (cancelled) return;

        const profile = response.data.user;

        setForm({
          fullName: profile.fullName || "",
          preferredLanguage: profile.preferredLanguage || "en",
        });

        setAccount({
          username: profile.username || "",
          email: profile.email || "",
        });

        updateUser(profile);
      } catch (err) {
        if (cancelled) return;

        if (err.response?.status === 401) {
          logout();
          navigate("/login", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message || "Unable to load profile."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [logout, navigate, updateUser]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
    setError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await api.put("/profile", form);
      const updatedUser = response.data.user;

      setForm({
        fullName: updatedUser.fullName || "",
        preferredLanguage: updatedUser.preferredLanguage || "en",
      });

      setAccount({
        username: updatedUser.username || "",
        email: updatedUser.email || "",
      });

      updateUser(updatedUser);
      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleThemeChange = (nextTheme) => {
    if (!["light", "dark", "cappuccino"].includes(nextTheme)) return;
    setTheme(nextTheme);
  };

  if (loading) {
    return (
      <div className="mp-loading">
        <LoaderCircle className="mp-spinner" size={28} />
        <p>Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="mp-page">
      <header className="mp-header">
        <button
          type="button"
          className="mp-back"
          onClick={() => navigate("/dashboard")}
          aria-label="Back to dashboard"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="mp-header-copy">
          <span className="mp-header-eyebrow">YOUR ACCOUNT</span>
          <h1>Profile & Settings</h1>
          <p>Manage your personal details and preferences.</p>
        </div>
      </header>

      <main className="mp-main">
        {/* Profile identity */}
        <section className="mp-summary">
          <div className="mp-profile-top">
            <div className="mp-avatar">
              <UserRound size={30} strokeWidth={1.8} />
            </div>

            <div className="mp-profile-identity">
              <span className="mp-profile-label">PERSONAL ACCOUNT</span>
              <h2>{form.fullName || "MediVault User"}</h2>
              <p>@{account.username || "username"}</p>
            </div>

            <div className="mp-account-shield">
              <ShieldCheck size={20} />
            </div>
          </div>

          <div className="mp-account-details">
            <div className="mp-account-detail">
              <div className="mp-detail-icon">
                <Mail size={16} />
              </div>
              <div>
                <span>Email address</span>
                <strong>{account.email || "Email unavailable"}</strong>
              </div>
            </div>

            <div className="mp-account-detail">
              <div className="mp-detail-icon">
                <Languages size={16} />
              </div>
              <div>
                <span>Preferred language</span>
                <strong>
                  {languageNames[form.preferredLanguage] || "English"}
                </strong>
              </div>
            </div>
          </div>

          <div className="mp-account-status">
            <ShieldCheck size={15} />
            Your personal health account
          </div>
        </section>

        {/* Personal information */}
        <section className="mp-section">
          <div className="mp-section-heading">
            <div className="mp-section-icon">
              <UserRound size={19} />
            </div>

            <div>
              <h2>Personal information</h2>
              <p>Keep your account details up to date.</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="mp-field">
              <label htmlFor="mp-fullName">Full name</label>
              <input
                id="mp-fullName"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
                maxLength={100}
                required
              />
            </div>

            <div className="mp-field">
              <label htmlFor="mp-username">Username</label>

              <div className="mp-input-wrap mp-readonly">
                <AtSign size={17} />
                <input
                  id="mp-username"
                  value={account.username}
                  readOnly
                />
                <span className="mp-locked-label">Fixed</span>
              </div>

              <small>Your username cannot be changed here.</small>
            </div>

            <div className="mp-field">
              <label htmlFor="mp-email">Email address</label>

              <div className="mp-input-wrap mp-readonly">
                <Mail size={17} />
                <input
                  id="mp-email"
                  value={account.email}
                  readOnly
                />
                <span className="mp-locked-label">Fixed</span>
              </div>

              <small>Your registered email cannot be changed here.</small>
            </div>

            <div className="mp-field">
              <label htmlFor="mp-language">Preferred language</label>

              <div className="mp-select-wrap">
                <Languages size={17} />
                <select
                  id="mp-language"
                  name="preferredLanguage"
                  value={form.preferredLanguage}
                  onChange={handleChange}
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>

              <small>
                Choose your preferred language for MediVault AI.
              </small>
            </div>

            {message && (
              <div className="mp-message success">
                <CheckCircle2 size={17} />
                <span>{message}</span>
              </div>
            )}

            {error && (
              <div className="mp-message error">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="mp-save"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle className="mp-spinner" size={17} />
                  Saving changes...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Save changes
                </>
              )}
            </button>
          </form>
        </section>

        {/* Appearance */}
        <section className="mp-section mp-appearance-section">
          <div className="mp-section-heading">
            <div className="mp-section-icon">
              <Palette size={19} />
            </div>

            <div>
              <h2>Appearance</h2>
              <p>Choose how MediVault looks on your device.</p>
            </div>
          </div>

          <div className="mp-theme-options">
            {/* Light */}
            <button
              type="button"
              className={`mp-theme-option ${
                theme === "light" ? "active" : ""
              }`}
              onClick={() => handleThemeChange("light")}
              aria-pressed={theme === "light"}
            >
              <div className="mp-theme-preview light-preview">
                <Sun size={22} />
                <div className="mp-preview-lines">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              <div className="mp-theme-option-info">
                <strong>Light</strong>
                <span>Bright and clean</span>
              </div>

              <span className="mp-theme-radio">
                {theme === "light" && <span />}
              </span>
            </button>

            {/* Dark */}
            <button
              type="button"
              className={`mp-theme-option ${
                theme === "dark" ? "active" : ""
              }`}
              onClick={() => handleThemeChange("dark")}
              aria-pressed={theme === "dark"}
            >
              <div className="mp-theme-preview dark-preview">
                <Moon size={22} />
                <div className="mp-preview-lines">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              <div className="mp-theme-option-info">
                <strong>Dark</strong>
                <span>Comfortable in low light</span>
              </div>

              <span className="mp-theme-radio">
                {theme === "dark" && <span />}
              </span>
            </button>

            {/* Cappuccino */}
            <button
              type="button"
              className={`mp-theme-option ${
                theme === "cappuccino" ? "active" : ""
              }`}
              onClick={() => handleThemeChange("cappuccino")}
              aria-pressed={theme === "cappuccino"}
            >
              <div className="mp-theme-preview cappuccino-preview">
                <Coffee size={22} />
                <div className="mp-preview-lines">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              <div className="mp-theme-option-info">
                <strong>Cappuccino</strong>
                <span>Warm coffee tones</span>
              </div>

              <span className="mp-theme-radio">
                {theme === "cappuccino" && <span />}
              </span>
            </button>
          </div>

          <div className="mp-theme-note">
            <Settings2 size={15} />
            <span>
              Your appearance preference is saved automatically and
              applies throughout the app when supported by the app theme
              settings.
            </span>
          </div>
        </section>

        {/* Sign out */}
        <section className="mp-logout-card">
          <div className="mp-logout-info">
            <div className="mp-logout-icon">
              <LogOut size={19} />
            </div>

            <div>
              <h2>Sign out</h2>
              <p>
                Sign out of your MediVault account on this device.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="mp-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Sign out of account
            <ChevronRight size={17} />
          </button>
        </section>

        <p className="mp-footer-note">
          MediVault · Your health records, organised securely.
        </p>
      </main>
    </div>
  );
}
