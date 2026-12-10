
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Capacitor } from "@capacitor/core";

import { AuthProvider, useAuth } from "./context/AuthContext";
import useMobileApp from "./mobile/hooks/useMobileApp";

import MobileApp from "./mobile/MobileApp";
import MobileAuth from "./mobile/pages/auth/MobileAuth";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import Dashboard from "./pages/dashboard/Dashboard";
import AIAssistant from "./pages/ai-assistant/AIAssistant";
import MedicalRecords from "./pages/medical-records/MedicalRecords";
import Medicines from "./pages/medicines/Medicines";
import Appointments from "./pages/appointments/Appointments";
import MedicalHistory from "./pages/medical-history/MedicalHistory";
import Profile from "./pages/profile/Profile";

import "./index.css";

function WebsiteRoutes() {
  return (
    <Routes>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/ai-assistant" element={<AIAssistant />} />
      <Route path="/medical-records" element={<MedicalRecords />} />
      <Route path="/medicines" element={<Medicines />} />
      <Route path="/appointments" element={<Appointments />} />
      <Route path="/medical-history" element={<MedicalHistory />} />
      <Route path="/profile" element={<Profile />} />

      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />
    </Routes>
  );
}

function MobileAuthenticationRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={<MobileAuth mode="login" />}
      />

      <Route
        path="/register"
        element={<MobileAuth mode="register" />}
      />

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}

function WebsiteAuthenticationRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  const isMobile = useMobileApp();
  const isNative = Capacitor.isNativePlatform();

  const useMobileExperience = isMobile || isNative;

  if (loading) {
    return (
      <div className="loading">
        Loading MediVault...
      </div>
    );
  }

  if (!user) {
    return useMobileExperience
      ? <MobileAuthenticationRoutes />
      : <WebsiteAuthenticationRoutes />;
  }

  return useMobileExperience
    ? <MobileApp />
    : <WebsiteRoutes />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}
