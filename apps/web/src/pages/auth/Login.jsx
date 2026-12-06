
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeartPulse, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-logo">
          <HeartPulse size={30} />
          <span>MediVault</span>
        </div>

        <div className="brand-content">
          <span className="eyebrow">YOUR PERSONAL HEALTH SPACE</span>
          <h1>Your health records, always within reach.</h1>
          <p>
            Securely manage your medical history, prescriptions
            and healthcare information in one place.
          </p>

          <div className="trust-item">
            <ShieldCheck size={20} />
            Your health information belongs to you.
          </div>
        </div>

        <p className="brand-footer">
          Your Health. Your Records. Your Control.
        </p>
      </section>

      <section className="auth-form-section">
        <div className="auth-card">
          <div className="mobile-logo">
            <HeartPulse /> MediVault
          </div>

          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your account</h2>
          <p className="muted">
            Enter your credentials to access your health records.
          </p>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label>Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button className="primary-button" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account? <Link to="/register">Create account</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
