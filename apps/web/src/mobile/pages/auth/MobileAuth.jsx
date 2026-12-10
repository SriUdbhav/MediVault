
// import { useState } from "react";
// import {
//   Routes,
//   Route,
//   Link,
//   Navigate,
//   useNavigate,
// } from "react-router-dom";

// import {
//   HeartPulse,
//   ShieldCheck,
//   Eye,
//   EyeOff,
//   ArrowRight,
//   LockKeyhole,
//   Mail,
//   User,
//   Languages,
//   Moon,
//   Sun,
//   ArrowLeft,
//   LoaderCircle,
//   CheckCircle2,
// } from "lucide-react";

// import { useAuth } from "../../../context/AuthContext";

// import "./MobileAuth.css";

// function useMobileAuthTheme() {
//   const [theme, setTheme] = useState(
//     () => localStorage.getItem("medivault-mobile-theme") || "light"
//   );

//   const toggleTheme = () => {
//     setTheme((current) => {
//       const next = current === "light" ? "dark" : "light";
//       localStorage.setItem("medivault-mobile-theme", next);
//       return next;
//     });
//   };

//   return { theme, toggleTheme };
// }

// function AuthBrand() {
//   return (
//     <div className="mauth-brand">
//       <div className="mauth-brand-icon">
//         <HeartPulse size={25} strokeWidth={2.4} />
//       </div>

//       <span>MediVault</span>
//       <span className="mauth-brand-tag">PERSONAL HEALTH SPACE</span>
//     </div>
//   );
// }

// function AuthHeader({ theme, toggleTheme }) {
//   return (
//     <header className="mauth-header">
//       <AuthBrand />

//       <button
//         type="button"
//         className="mauth-theme-button"
//         onClick={toggleTheme}
//         aria-label="Toggle theme"
//       >
//         {theme === "light" ? (
//           <Moon size={18} />
//         ) : (
//           <Sun size={18} />
//         )}
//       </button>
//     </header>
//   );
// }

// function AuthFooter() {
//   return (
//     <footer className="mauth-footer">
//       <ShieldCheck size={15} />
//       <span>Your health information belongs to you.</span>
//     </footer>
//   );
// }

// function MobileLogin() {
//   const { login } = useAuth();
//   const navigate = useNavigate();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [showPassword, setShowPassword] = useState(false);
//   const [error, setError] = useState("");
//   const [submitting, setSubmitting] = useState(false);

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     setError("");
//     setSubmitting(true);

//     try {
//       await login({
//         email: email.trim(),
//         password,
//       });

//       navigate("/dashboard", { replace: true });
//     } catch (err) {
//       setError(
//         err.response?.data?.message ||
//           "Unable to sign in. Please check your credentials."
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   return (
//     <div className="mauth-content">
//       <div className="mauth-heading">
//         <div className="mauth-eyebrow">
//           <span className="mauth-eyebrow-dot" />
//           WELCOME BACK
//         </div>

//         <h1>Sign in to MediVault</h1>

//         <p>
//           Your health records, prescriptions and healthcare
//           information — all in one secure place.
//         </p>
//       </div>

//       <form className="mauth-form" onSubmit={handleSubmit}>
//         {error && (
//           <div className="mauth-error" role="alert">
//             <span>{error}</span>
//           </div>
//         )}

//         <div className="mauth-field">
//           <label htmlFor="mobile-login-email">
//             Email address
//           </label>

//           <div className="mauth-input-wrap">
//             <Mail size={18} />

//             <input
//               id="mobile-login-email"
//               type="email"
//               placeholder="you@example.com"
//               autoComplete="email"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               required
//             />
//           </div>
//         </div>

//         <div className="mauth-field">
//           <label htmlFor="mobile-login-password">
//             Password
//           </label>

//           <div className="mauth-input-wrap">
//             <LockKeyhole size={18} />

//             <input
//               id="mobile-login-password"
//               type={showPassword ? "text" : "password"}
//               placeholder="Enter your password"
//               autoComplete="current-password"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//               required
//             />

//             <button
//               type="button"
//               className="mauth-password-toggle"
//               onClick={() => setShowPassword((value) => !value)}
//               aria-label={
//                 showPassword ? "Hide password" : "Show password"
//               }
//             >
//               {showPassword ? (
//                 <EyeOff size={18} />
//               ) : (
//                 <Eye size={18} />
//               )}
//             </button>
//           </div>
//         </div>

//         <button
//           type="submit"
//           className="mauth-submit"
//           disabled={submitting}
//         >
//           {submitting ? (
//             <>
//               <LoaderCircle className="mauth-spinner" size={19} />
//               Signing in...
//             </>
//           ) : (
//             <>
//               Sign in
//               <ArrowRight size={19} />
//             </>
//           )}
//         </button>
//       </form>

//       <div className="mauth-divider">
//         <span>NEW TO MEDIVAULT?</span>
//       </div>

//       <Link to="/register" className="mauth-secondary-button">
//         Create an account
//         <ArrowRight size={17} />
//       </Link>

//       <div className="mauth-security-note">
//         <ShieldCheck size={19} />

//         <div>
//           <strong>Secure health management</strong>
//           <span>
//             Access your personal health information securely.
//           </span>
//         </div>
//       </div>
//     </div>
//   );
// }

// function MobileRegister() {
//   const { register } = useAuth();
//   const navigate = useNavigate();

//   const [form, setForm] = useState({
//     fullName: "",
//     username: "",
//     email: "",
//     password: "",
//     preferredLanguage: "en",
//   });

//   const [showPassword, setShowPassword] = useState(false);
//   const [error, setError] = useState("");
//   const [submitting, setSubmitting] = useState(false);

//   const handleChange = (e) => {
//     const { name, value } = e.target;

//     setForm((previous) => ({
//       ...previous,
//       [name]: value,
//     }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     setError("");
//     setSubmitting(true);

//     try {
//       await register({
//         ...form,
//         fullName: form.fullName.trim(),
//         username: form.username.trim(),
//         email: form.email.trim(),
//       });

//       navigate("/dashboard", { replace: true });
//     } catch (err) {
//       setError(
//         err.response?.data?.message ||
//           "Registration failed. Please try again."
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   return (
//     <div className="mauth-content mauth-register-content">
//       <Link to="/login" className="mauth-back-link">
//         <ArrowLeft size={17} />
//         Back to login
//       </Link>

//       <div className="mauth-heading">
//         <div className="mauth-eyebrow">
//           <span className="mauth-eyebrow-dot" />
//           JOIN MEDIVAULT
//         </div>

//         <h1>Create your account</h1>

//         <p>
//           Start managing your healthcare information in one
//           secure place.
//         </p>
//       </div>

//       <form className="mauth-form" onSubmit={handleSubmit}>
//         {error && (
//           <div className="mauth-error" role="alert">
//             {error}
//           </div>
//         )}

//         <div className="mauth-field">
//           <label htmlFor="mobile-register-name">
//             Full name
//           </label>

//           <div className="mauth-input-wrap">
//             <User size={18} />

//             <input
//               id="mobile-register-name"
//               name="fullName"
//               placeholder="Your full name"
//               value={form.fullName}
//               onChange={handleChange}
//               maxLength={100}
//               autoComplete="name"
//               required
//             />
//           </div>
//         </div>

//         <div className="mauth-field">
//           <label htmlFor="mobile-register-username">
//             Username
//           </label>

//           <div className="mauth-input-wrap">
//             <User size={18} />

//             <input
//               id="mobile-register-username"
//               name="username"
//               placeholder="Choose a username"
//               value={form.username}
//               onChange={handleChange}
//               minLength={3}
//               maxLength={30}
//               pattern="[a-zA-Z0-9_]+"
//               title="Use only letters, numbers and underscores."
//               autoComplete="username"
//               required
//             />
//           </div>
//         </div>

//         <div className="mauth-field">
//           <label htmlFor="mobile-register-email">
//             Email address
//           </label>

//           <div className="mauth-input-wrap">
//             <Mail size={18} />

//             <input
//               id="mobile-register-email"
//               name="email"
//               type="email"
//               placeholder="you@example.com"
//               value={form.email}
//               onChange={handleChange}
//               autoComplete="email"
//               required
//             />
//           </div>
//         </div>

//         <div className="mauth-field">
//           <label htmlFor="mobile-register-password">
//             Password
//           </label>

//           <div className="mauth-input-wrap">
//             <LockKeyhole size={18} />

//             <input
//               id="mobile-register-password"
//               name="password"
//               type={showPassword ? "text" : "password"}
//               placeholder="At least 12 characters"
//               value={form.password}
//               onChange={handleChange}
//               minLength={12}
//               maxLength={128}
//               autoComplete="new-password"
//               required
//             />

//             <button
//               type="button"
//               className="mauth-password-toggle"
//               onClick={() => setShowPassword((value) => !value)}
//               aria-label={
//                 showPassword ? "Hide password" : "Show password"
//               }
//             >
//               {showPassword ? (
//                 <EyeOff size={18} />
//               ) : (
//                 <Eye size={18} />
//               )}
//             </button>
//           </div>

//           <span className="mauth-field-hint">
//             Use at least 12 characters.
//           </span>
//         </div>

//         <div className="mauth-field">
//           <label htmlFor="mobile-register-language">
//             Preferred language
//           </label>

//           <div className="mauth-input-wrap mauth-select-wrap">
//             <Languages size={18} />

//             <select
//               id="mobile-register-language"
//               name="preferredLanguage"
//               value={form.preferredLanguage}
//               onChange={handleChange}
//             >
//               <option value="en">English</option>
//               <option value="te">Telugu</option>
//               <option value="hi">Hindi</option>
//             </select>
//           </div>
//         </div>

//         <button
//           type="submit"
//           className="mauth-submit"
//           disabled={submitting}
//         >
//           {submitting ? (
//             <>
//               <LoaderCircle className="mauth-spinner" size={19} />
//               Creating account...
//             </>
//           ) : (
//             <>
//               Create account
//               <ArrowRight size={19} />
//             </>
//           )}
//         </button>
//       </form>

//       <p className="mauth-switch">
//         Already have an account?{" "}
//         <Link to="/login">Sign in</Link>
//       </p>

//       <div className="mauth-security-note">
//         <CheckCircle2 size={19} />

//         <div>
//           <strong>You're in control</strong>
//           <span>
//             Your health information stays associated with your account.
//           </span>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function MobileAuth() {
//   const { theme, toggleTheme } = useMobileAuthTheme();

//   return (
//     <div className="medivault-mobile">
//       <main className="mauth-page" data-theme={theme}>
//         <div className="mauth-background-decoration mauth-decoration-one" />
//         <div className="mauth-background-decoration mauth-decoration-two" />

//         <div className="mauth-container">
//           <AuthHeader
//             theme={theme}
//             toggleTheme={toggleTheme}
//           />

//           <Routes>
//             <Route
//               path="/register"
//               element={<MobileRegister />}
//             />

//             <Route
//               path="/login"
//               element={<MobileLogin />}
//             />

//             <Route
//               path="*"
//               element={<Navigate to="/login" replace />}
//             />
//           </Routes>

//           <AuthFooter />
//         </div>
//       </main>
//     </div>
//   );
// }


import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  HeartPulse,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
  Mail,
  User,
  Languages,
  Moon,
  Sun,
  ArrowLeft,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";

import "./MobileAuth.css";

const styles = {
  page: {
    minHeight: "100vh",
    width: "100%",
    boxSizing: "border-box",
    padding: "22px 20px 28px",
    display: "flex",
    justifyContent: "center",
    background: "linear-gradient(145deg, #edf6ff 0%, #f8fbff 48%, #eaf4ff 100%)",
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
  },

  shell: {
    width: "100%",
    maxWidth: "430px",
    display: "flex",
    flexDirection: "column",
    minHeight: "calc(100vh - 50px)",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "35px",
  },

  brand: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "21px",
    fontWeight: 800,
    color: "#142b49",
  },

  brandIcon: {
    width: "43px",
    height: "43px",
    borderRadius: "14px",
    background: "#0879c9",
    color: "#fff",
    display: "grid",
    placeItems: "center",
  },

  themeButton: {
    width: "42px",
    height: "42px",
    borderRadius: "14px",
    border: "1px solid #dce8f4",
    background: "#fff",
    color: "#36516f",
    display: "grid",
    placeItems: "center",
    cursor: "pointer",
  },

  card: {
    width: "100%",
    boxSizing: "border-box",
    padding: "30px 25px",
    borderRadius: "25px",
    background: "#fff",
    border: "1px solid #e7eef7",
    boxShadow: "0 16px 45px rgba(35,78,122,0.09)",
  },

  eyebrow: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    color: "#0879c9",
    fontSize: "11px",
    fontWeight: 800,
    letterSpacing: "1.5px",
    marginBottom: "13px",
  },

  dot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#0a9b78",
  },

  heading: {
    fontSize: "28px",
    lineHeight: 1.2,
    fontWeight: 800,
    color: "#14243b",
    margin: "0 0 10px",
  },

  description: {
    fontSize: "13px",
    lineHeight: 1.7,
    color: "#7b8ba0",
    margin: "0 0 27px",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "17px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    minWidth: 0,
  },

  label: {
    fontSize: "12px",
    fontWeight: 700,
    color: "#344b67",
  },

  inputWrap: {
    height: "49px",
    display: "flex",
    alignItems: "center",
    gap: "11px",
    padding: "0 14px",
    border: "1px solid #e2eaf3",
    borderRadius: "12px",
    background: "#f8fafd",
    color: "#8b9bb0",
    boxSizing: "border-box",
    minWidth: 0,
  },

  input: {
    width: "100%",
    minWidth: 0,
    height: "100%",
    border: "none",
    outline: "none",
    background: "transparent",
    color: "#172b4d",
    fontSize: "13px",
    fontFamily: "inherit",
  },

  passwordButton: {
    border: "none",
    background: "transparent",
    color: "#8192a8",
    padding: "5px",
    display: "grid",
    placeItems: "center",
    cursor: "pointer",
    flexShrink: 0,
  },

  submit: {
    width: "100%",
    minHeight: "50px",
    marginTop: "5px",
    border: "none",
    borderRadius: "13px",
    background: "linear-gradient(100deg, #0879c9, #0968b4)",
    color: "#fff",
    fontSize: "14px",
    fontWeight: 750,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "10px",
    cursor: "pointer",
  },

  secondary: {
    width: "100%",
    minHeight: "48px",
    boxSizing: "border-box",
    border: "1px solid #dce8f4",
    borderRadius: "12px",
    background: "#fff",
    color: "#0879c9",
    textDecoration: "none",
    fontSize: "13px",
    fontWeight: 750,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "9px",
  },

  divider: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    margin: "23px 0 16px",
    color: "#9aa8b9",
    fontSize: "10px",
    fontWeight: 800,
    letterSpacing: "1.2px",
  },

  security: {
    display: "flex",
    alignItems: "flex-start",
    gap: "11px",
    marginTop: "24px",
    padding: "15px",
    borderRadius: "13px",
    background: "#f1f8ff",
    color: "#0879c9",
  },

  securityText: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },

  securityTitle: {
    color: "#294967",
    fontSize: "12px",
    fontWeight: 750,
  },

  securityDescription: {
    color: "#8191a5",
    fontSize: "11px",
    lineHeight: 1.5,
  },

  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "7px",
    color: "#8192a6",
    fontSize: "11px",
    marginTop: "auto",
    paddingTop: "25px",
  },

  error: {
    padding: "11px 13px",
    borderRadius: "10px",
    color: "#b42318",
    background: "#fff1f0",
    fontSize: "12px",
  },

  back: {
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
    color: "#0879c9",
    textDecoration: "none",
    fontSize: "12px",
    fontWeight: 700,
    marginBottom: "23px",
  },

  hint: {
    color: "#91a0b1",
    fontSize: "10px",
  },

  switch: {
    textAlign: "center",
    fontSize: "12px",
    color: "#8191a5",
    margin: "21px 0 0",
  },
};

function useMobileAuthTheme() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("medivault-mobile-theme") || "light"
  );

  const toggleTheme = () => {
    setTheme((current) => {
      const next = current === "light" ? "dark" : "light";
      localStorage.setItem("medivault-mobile-theme", next);
      return next;
    });
  };

  return { theme, toggleTheme };
}

function AuthHeader({ theme, toggleTheme }) {
  return (
    <header style={styles.header}>
      <div style={styles.brand}>
        <div style={styles.brandIcon}>
          <HeartPulse size={25} strokeWidth={2.4} />
        </div>
        <span>MediVault</span>
      </div>

      <button
        type="button"
        style={styles.themeButton}
        onClick={toggleTheme}
        aria-label="Toggle theme"
      >
        {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
      </button>
    </header>
  );
}

function AuthFooter() {
  return (
    <footer style={styles.footer}>
      <ShieldCheck size={15} />
      <span>Your health information belongs to you.</span>
    </footer>
  );
}

function InputField({
  id,
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  required = true,
  minLength,
  maxLength,
  pattern,
  title,
  rightElement,
  name,
}) {
  return (
    <div style={styles.field}>
      <label htmlFor={id} style={styles.label}>
        {label}
      </label>

      <div style={styles.inputWrap}>
        <Icon size={18} style={{ flexShrink: 0 }} />

        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          title={title}
          style={styles.input}
        />

        {rightElement}
      </div>
    </div>
  );
}

function MobileLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to sign in. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={styles.card} className="mauth-form-card">
      <div style={styles.eyebrow}>
        <span style={styles.dot} />
        WELCOME BACK
      </div>

      <h1 style={styles.heading}>Sign in to MediVault</h1>

      <p style={styles.description}>
        Your health records, prescriptions and healthcare information — all in one secure place.
      </p>

      <form onSubmit={handleSubmit} style={styles.form}>
        {error && <div style={styles.error}>{error}</div>}

        <InputField
          id="mobile-login-email"
          label="Email address"
          icon={Mail}
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <InputField
          id="mobile-login-password"
          label="Password"
          icon={LockKeyhole}
          type={showPassword ? "text" : "password"}
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          rightElement={
            <button
              type="button"
              style={styles.passwordButton}
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />

        <button type="submit" style={styles.submit} disabled={submitting}>
          {submitting ? (
            <>
              <LoaderCircle size={18} className="mauth-spinner" />
              Signing in...
            </>
          ) : (
            <>
              Sign in <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <div style={styles.divider}>
        <span style={{ flex: 1, height: 1, background: "#e9eef5" }} />
        NEW TO MEDIVAULT?
        <span style={{ flex: 1, height: 1, background: "#e9eef5" }} />
      </div>

      <Link to="/register" style={styles.secondary}>
        Create an account <ArrowRight size={17} />
      </Link>

      <div style={styles.security}>
        <ShieldCheck size={20} />
        <div style={styles.securityText}>
          <strong style={styles.securityTitle}>Secure health management</strong>
          <span style={styles.securityDescription}>
            Access your personal health information securely.
          </span>
        </div>
      </div>
    </section>
  );
}

function MobileRegister() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    preferredLanguage: "en",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register({
        ...form,
        fullName: form.fullName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={styles.card} className="mauth-form-card">
      <Link to="/login" style={styles.back}>
        <ArrowLeft size={17} /> Back to login
      </Link>

      <h1 style={styles.heading}>Create your account</h1>

      <p style={styles.description}>
        Start managing your healthcare information in one secure place.
      </p>

      <form onSubmit={handleSubmit} style={styles.form}>
        {error && <div style={styles.error}>{error}</div>}

        <InputField
          id="mobile-register-name"
          name="fullName"
          label="Full name"
          icon={User}
          placeholder="Your full name"
          autoComplete="name"
          value={form.fullName}
          onChange={handleChange}
          maxLength={100}
        />

        <InputField
          id="mobile-register-username"
          name="username"
          label="Username"
          icon={User}
          placeholder="Choose a username"
          autoComplete="username"
          value={form.username}
          onChange={handleChange}
          minLength={3}
          maxLength={30}
          pattern="[a-zA-Z0-9_]+"
        />

        <InputField
          id="mobile-register-email"
          name="email"
          label="Email address"
          icon={Mail}
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
        />

        <InputField
          id="mobile-register-password"
          name="password"
          label="Password"
          icon={LockKeyhole}
          type={showPassword ? "text" : "password"}
          placeholder="At least 12 characters"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          minLength={12}
          maxLength={128}
          rightElement={
            <button
              type="button"
              style={styles.passwordButton}
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />

        <span style={styles.hint}>Use at least 12 characters.</span>

        <div style={styles.field}>
          <label htmlFor="mobile-register-language" style={styles.label}>
            Preferred language
          </label>

          <div style={styles.inputWrap}>
            <Languages size={18} />

            <select
              id="mobile-register-language"
              name="preferredLanguage"
              value={form.preferredLanguage}
              onChange={handleChange}
              style={{ ...styles.input, cursor: "pointer" }}
            >
              <option value="en">English</option>
              <option value="te">Telugu</option>
              <option value="hi">Hindi</option>
            </select>
          </div>
        </div>

        <button type="submit" style={styles.submit} disabled={submitting}>
          {submitting ? (
            <>
              <LoaderCircle size={18} className="mauth-spinner" />
              Creating account...
            </>
          ) : (
            <>
              Create account <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <p style={styles.switch}>
        Already have an account?{" "}
        <Link to="/login" style={{ color: "#0879c9", fontWeight: 800 }}>
          Sign in
        </Link>
      </p>

      <div style={styles.security}>
        <CheckCircle2 size={20} />
        <div style={styles.securityText}>
          <strong style={styles.securityTitle}>You're in control</strong>
          <span style={styles.securityDescription}>
            Your health information stays associated with your account.
          </span>
        </div>
      </div>
    </section>
  );
}

export default function MobileAuth({ mode = "login" }) {
  const { theme, toggleTheme } = useMobileAuthTheme();

  const dark = theme === "dark";

  const pageStyle = {
    ...styles.page,
    background: dark
      ? "linear-gradient(145deg, #101d30, #15263b)"
      : styles.page.background,
  };

  const themeOverrides = dark
    ? {
        card: {
          ...styles.card,
          background: "#1c2d43",
          borderColor: "#2b4059",
        },
        heading: { ...styles.heading, color: "#edf5ff" },
        label: { ...styles.label, color: "#d5e2f0" },
        description: { ...styles.description, color: "#a9bbcf" },
        inputWrap: {
          ...styles.inputWrap,
          background: "#15263b",
          borderColor: "#354b64",
        },
        input: { ...styles.input, color: "#edf5ff" },
        security: { ...styles.security, background: "#243b55" },
        securityTitle: { ...styles.securityTitle, color: "#e3effc" },
        securityDescription: { ...styles.securityDescription, color: "#a9bbcf" },
      }
    : {};

  const selectedStyles = {
    ...styles,
    ...themeOverrides,
  };

  return (
    <div className="medivault-mobile mauth-root">
      <main style={pageStyle}>
        <div style={styles.shell}>
          <AuthHeader theme={theme} toggleTheme={toggleTheme} />

          {mode === "register" ? (
            <MobileRegister />
          ) : (
            <MobileLogin />
          )}

          <AuthFooter />
        </div>
      </main>
    </div>
  );
}


