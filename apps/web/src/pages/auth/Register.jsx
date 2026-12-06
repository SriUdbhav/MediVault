
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    preferredLanguage: "en"
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="register-page">
      <div className="register-card">
        <Link to="/" className="back-link">← Back to login</Link>

        <span className="eyebrow">JOIN MEDIVAULT</span>
        <h2>Create your account</h2>
        <p className="muted">
          Start managing your healthcare information securely.
        </p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Full name</label>
          <input
            name="fullName"
            placeholder="Your full name"
            value={form.fullName}
            onChange={handleChange}
            maxLength={100}
            required
          />

          <label>Username</label>
          <input
            name="username"
            placeholder="Choose a username"
            value={form.username}
            onChange={handleChange}
            minLength={3}
            maxLength={30}
            pattern="[a-zA-Z0-9_]+"
            required
          />

          <label>Email address</label>
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="At least 12 characters"
            value={form.password}
            onChange={handleChange}
            minLength={12}
            maxLength={128}
            required
          />

          <label>Preferred language</label>
          <select
            name="preferredLanguage"
            value={form.preferredLanguage}
            onChange={handleChange}
          >
            <option value="en">English</option>
            <option value="te">Telugu</option>
            <option value="hi">Hindi</option>
          </select>

          <button className="primary-button" disabled={submitting}>
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already registered? <Link to="/">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
