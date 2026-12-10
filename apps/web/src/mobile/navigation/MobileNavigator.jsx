
import { Routes, Route, Navigate } from "react-router-dom";

import MobileDashboard from "../pages/dashboard/MobileDashboard";
import MobileRecords from "../pages/records/MobileRecords";
import MobileAIAssistant from "../pages/ai-assistant/MobileAIAssistant";
import MobileAppointments from "../pages/appointments/MobileAppointments";
import MobileMedicines from "../pages/medicines/MobileMedicines";
import MobileMedicalHistory from "../pages/medical-history/MobileMedicalHistory";
import MobileProfile from "../pages/profile/MobileProfile";
import MobileNotifications from "../pages/notifications/MobileNotifications";

export default function MobileNavigator() {
  return (
    <Routes>
      <Route index element={<Navigate to="dashboard" replace />} />

      <Route path="dashboard" element={<MobileDashboard />} />
      <Route path="medical-records" element={<MobileRecords />} />
      <Route path="ai-assistant" element={<MobileAIAssistant />} />
      <Route path="appointments" element={<MobileAppointments />} />
      <Route path="medicines" element={<MobileMedicines />} />
      <Route path="medical-history" element={<MobileMedicalHistory />} />
      <Route path="profile" element={<MobileProfile />} />
      <Route path="notifications" element={<MobileNotifications />} />

      <Route path="*" element={<Navigate to="dashboard" replace />} />
    </Routes>
  );
}
