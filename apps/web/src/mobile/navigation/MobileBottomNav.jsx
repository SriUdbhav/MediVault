
import { NavLink } from "react-router-dom";
import {
  House,
  FileText,
  BrainCircuit,
  CalendarDays,
  UserRound,
  Pill,
  History,
} from "lucide-react";
import "./MobileBottomNav.css";

const items = [
  { to: "/dashboard", label: "Home", icon: House },
  { to: "/medical-records", label: "Records", icon: FileText },
  { to: "/medical-history", label: "History", icon: History },
  { to: "/medicines", label: "Medicines", icon: Pill },
  { to: "/ai-assistant", label: "AI Assistant", icon: BrainCircuit },
  { to: "/appointments", label: "Visits", icon: CalendarDays },
  { to: "/profile", label: "Profile", icon: UserRound },
];

export default function MobileBottomNav() {
  return (
    <nav className="mv-bottom-nav" aria-label="Main navigation">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `mv-nav-item ${isActive ? "is-active" : ""}`
          }
        >
          <span className="mv-nav-icon">
            <Icon size={20} strokeWidth={1.9} />
          </span>
          <span className="mv-nav-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
