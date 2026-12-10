
import { Routes, Route, Navigate } from "react-router-dom";

import MobileLayout from "./components/layout/MobileLayout";
import MobileNavigator from "./navigation/MobileNavigator";
import MobileAuth from "./pages/auth/MobileAuth";

import "./styles/mobile-global.css";
import "./MobileApp.css";

export default function MobileApp() {
  return (
    <div className="medivault-mobile">
      <Routes>
        <Route
          path="/login"
          element={<MobileAuth mode="login" />}
        />

        <Route
          path="/register"
          element={<MobileAuth mode="register" />}
        />

        <Route element={<MobileLayout />}>
          <Route
            path="/*"
            element={<MobileNavigator />}
          />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </div>
  );
}
