import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  FileText,
  Home,
  Menu,
  Pill,
  UserRound,
  X,
  Brain,
  ClipboardList,
} from "lucide-react";
import "./MobileAppShell.css";

const primaryLinks = [
  { path: "/dashboard", label: "Home", icon: Home },
  { path: "/medical-records", label: "Records", icon: FileText },
  { path: "/ai-assistant", label: "AI", icon: Brain },
  { path: "/appointments", label: "Visits", icon: CalendarDays },
];

const moreLinks = [
  { path: "/medicines", label: "Medicines", icon: Pill },
  { path: "/medical-history", label: "Medical History", icon: ClipboardList },
  { path: "/profile", label: "Profile & Settings", icon: UserRound },
];

export default function MobileAppShell({ children }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  const currentPage =
    [...primaryLinks, ...moreLinks].find(
      (item) => item.path === location.pathname
    )?.label || "MediVault";

  return (
    <div className="mobile-app-shell">
      <header className="mobile-topbar">
        <div className="mobile-brand">
          <div className="mobile-brand-icon">
            <Activity size={21} />
          </div>
          <div>
            <strong>MediVault</strong>
            <span>{currentPage}</span>
          </div>
        </div>

        <NavLink
          to="/profile"
          className="mobile-profile-button"
          aria-label="Open profile"
        >
          <UserRound size={21} />
        </NavLink>
      </header>

      <main className="mobile-page-content">{children}</main>

      {moreOpen && (
        <>
          <button
            className="mobile-more-backdrop"
            onClick={() => setMoreOpen(false)}
            aria-label="Close menu"
          />

          <div className="mobile-more-menu">
            <div className="mobile-more-heading">
              <strong>More features</strong>
              <button onClick={() => setMoreOpen(false)} aria-label="Close">
                <X size={19} />
              </button>
            </div>

            {moreLinks.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  `mobile-more-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={20} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </>
      )}

      <nav className="mobile-bottom-nav">
        {primaryLinks.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `mobile-nav-item ${isActive ? "active" : ""}`
            }
          >
            <Icon size={21} strokeWidth={2} />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          className={`mobile-nav-item ${moreOpen ? "active" : ""}`}
          onClick={() => setMoreOpen((value) => !value)}
        >
          <Menu size={21} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}