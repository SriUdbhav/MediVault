
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  AtSign,
  Languages,
  Save,
  ArrowLeft,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import "./Profile.css";

function Profile() {
  const navigate = useNavigate();
  const { logout, updateUser } = useAuth();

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
          navigate("/", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message || "Unable to load profile."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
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
        fullName: updatedUser.fullName,
        preferredLanguage: updatedUser.preferredLanguage,
      });

      setAccount({
        username: updatedUser.username || "",
        email: updatedUser.email || "",
      });

      // Synchronize updated profile across the application.
      updateUser(updatedUser);

      setMessage("Profile updated successfully!");
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-loading">
        <LoaderCircle className="profile-spinner" size={30} />
        <p>Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <header className="profile-header">
        <button
          type="button"
          className="profile-back-button"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <div>
          <h1>Profile & Settings</h1>
          <p>Manage your personal information and preferences.</p>
        </div>
      </header>

      <div className="profile-layout">
        <section className="profile-card profile-summary">
          <div className="profile-avatar">
            <UserRound size={38} />
          </div>

          <h2>{form.fullName || "MediVault User"}</h2>
          <p>@{account.username}</p>

          <div className="profile-verified">
            <ShieldCheck size={17} />
            Personal health account
          </div>

          <div className="profile-summary-info">
            <div>
              <Mail size={17} />
              <span>{account.email}</span>
            </div>

            <div>
              <Languages size={17} />
              <span>
                {form.preferredLanguage === "te"
                  ? "Telugu"
                  : form.preferredLanguage === "hi"
                  ? "Hindi"
                  : "English"}
              </span>
            </div>
          </div>
        </section>

        <section className="profile-card profile-edit-card">
          <div className="profile-section-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Update your account details and preferences.</p>
            </div>

            <UserRound size={23} />
          </div>

          <form onSubmit={handleSave}>
            <div className="profile-field">
              <label htmlFor="fullName">Full Name</label>

              <input
                id="fullName"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
                maxLength={100}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="username">Username</label>

              <div className="profile-readonly-field">
                <AtSign size={18} />

                <input
                  id="username"
                  value={account.username}
                  readOnly
                />
              </div>

              <small>Username cannot be changed here.</small>
            </div>

            <div className="profile-field">
              <label htmlFor="email">Email Address</label>

              <div className="profile-readonly-field">
                <Mail size={18} />

                <input
                  id="email"
                  value={account.email}
                  readOnly
                />
              </div>

              <small>Email cannot be changed here.</small>
            </div>

            <div className="profile-field">
              <label htmlFor="preferredLanguage">
                Preferred Language
              </label>

              <select
                id="preferredLanguage"
                name="preferredLanguage"
                value={form.preferredLanguage}
                onChange={handleChange}
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>

              <small>
                Select your preferred language for MediVault AI.
              </small>
            </div>

            {message && (
              <div className="profile-success">
                {message}
              </div>
            )}

            {error && (
              <div className="profile-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="profile-save-button"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle
                    className="profile-spinner"
                    size={18}
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Save Changes
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default Profile;
