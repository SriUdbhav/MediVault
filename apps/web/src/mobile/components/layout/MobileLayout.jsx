
import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import MobileBottomNav from "../../navigation/MobileBottomNav";
import "./MobileLayout.css";

const VALID_THEMES = ["light", "dark", "cappuccino"];

export default function MobileLayout() {
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("medivault-mobile-theme");

    return VALID_THEMES.includes(savedTheme)
      ? savedTheme
      : "light";
  });

  useEffect(() => {
    localStorage.setItem("medivault-mobile-theme", theme);
  }, [theme]);

  return (
    <div
      className={`mobile-layout theme-${theme}`}
      data-theme={theme}
    >
      <main className="mobile-main">
        <Outlet context={{ theme, setTheme }} />
      </main>

      <MobileBottomNav />
    </div>
  );
}
