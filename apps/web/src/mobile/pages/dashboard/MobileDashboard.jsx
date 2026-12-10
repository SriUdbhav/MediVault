
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Bell,
  CalendarDays,
  ChevronRight,
  Clock3,
  FileText,
  Pill,
  RefreshCw,
  Sparkles,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import api from "../../../services/api";
import HumanBody3D from "../../../components/body-map/HumanBody3D";

import "./MobileDashboard.css";

const getArray = (response, key) => {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];

  return [];
};

const formatDate = (value) => {
  if (!value) return "Date not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
};

const getProfileImage = (profile) => {
  const candidates = [
    profile?.profilePicture,
    profile?.profileImage,
    profile?.profilePhoto,
    profile?.profilePic,
    profile?.avatar,
    profile?.avatarUrl,
    profile?.photoURL,
    profile?.image,
    profile?.picture,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }

    if (
      candidate &&
      typeof candidate === "object" &&
      typeof candidate.url === "string" &&
      candidate.url.trim()
    ) {
      return candidate.url;
    }
  }

  return "";
};

// Preserve the complete AI-generated region objects.
// HumanBody3D needs regionId, layer, side and status.
const getHighlightedRegions = (records) => {
  const regions = new Map();

  records.forEach((record) => {
    if (!record || typeof record !== "object") return;

    if (
      String(record.analysisStatus || "").toLowerCase() !==
      "completed"
    ) {
      return;
    }

    if (!Array.isArray(record.bodyRegions)) return;

    record.bodyRegions.forEach((region) => {
      if (
        !region ||
        typeof region !== "object" ||
        region.status !== "affected"
      ) {
        return;
      }

      const regionId = region.regionId || region.name;

      if (!regionId) return;

      const key = [
        regionId,
        region.side || "",
        region.layer || "",
      ].join("_");

      regions.set(key, region);
    });
  });

  return Array.from(regions.values());
};

export default function MobileDashboard() {
  const { user } = useAuth();

  const [records, setRecords] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [unauthorized, setUnauthorized] = useState(false);

  const highlightedRegions = useMemo(
    () => getHighlightedRegions(records),
    [records]
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setUnauthorized(false);

    try {
      const results = await Promise.allSettled([
        api.get("/records"),
        api.get("/medicines"),
        api.get("/appointments"),
        api.get("/notifications"),
      ]);

      const hasUnauthorized = results.some(
        (result) =>
          result.status === "rejected" &&
          result.reason?.response?.status === 401
      );

      if (hasUnauthorized) {
        setUnauthorized(true);
      }

      if (results[0].status === "fulfilled") {
        setRecords(getArray(results[0].value, "records"));
      }

      if (results[1].status === "fulfilled") {
        setMedicines(getArray(results[1].value, "medicines"));
      }

      if (results[2].status === "fulfilled") {
        setAppointments(
          getArray(results[2].value, "appointments")
        );
      }

      if (results[3].status === "fulfilled") {
        setNotifications(
          getArray(results[3].value, "notifications")
        );
      }

      const allFailed = results.every(
        (result) => result.status === "rejected"
      );

      if (allFailed && !hasUnauthorized) {
        setLoadError(
          "Unable to load dashboard data. Please try again."
        );
      }
    } catch {
      setLoadError(
        "Something went wrong while loading your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Log the complete objects being sent to the 3D viewer.
  useEffect(() => {
    console.log(
      "[MediVault Dashboard] ORIGINAL BODY REGIONS:",
      highlightedRegions
    );
  }, [highlightedRegions]);

  const firstName =
    user?.name?.split(" ")[0] ||
    user?.fullName?.split(" ")[0] ||
    "there";

  const profileName =
    user?.name || user?.fullName || user?.email || "";

  const profileInitial = profileName.trim().charAt(0).toUpperCase();
  const profileImage = getProfileImage(user);

  const upcomingAppointments = appointments
    .filter((appointment) => {
      const status = String(
        appointment.status || "Upcoming"
      ).toLowerCase();

      return status === "upcoming";
    })
    .sort(
      (a, b) =>
        new Date(a.appointmentDate) -
        new Date(b.appointmentDate)
    )
    .slice(0, 2);

  const unreadNotifications = notifications.filter(
    (notification) =>
      !notification.read && !notification.isRead
  ).length;

  return (
    <main className="mdashboard">
      <header className="mdashboard-header">
        <div className="mdashboard-welcome">
          <p className="mdashboard-eyebrow">MEDIVAULT</p>

          <h1>
            {getGreeting()}, {firstName}
          </h1>

          <p className="mdashboard-subtitle">
            Your health, all in one place.
          </p>
        </div>

        <div className="mdashboard-header-actions">
          <Link
            to="/notifications"
            className="mdashboard-notification"
            aria-label="Notifications"
          >
            <Bell size={21} />

            {unreadNotifications > 0 && (
              <span className="mdashboard-notification-count">
                {unreadNotifications > 99
                  ? "99+"
                  : unreadNotifications}
              </span>
            )}
          </Link>

          <Link
            to="/profile"
            className="mdashboard-profile-avatar"
            aria-label="Open profile"
            title="My Profile"
          >
            {profileImage && (
              <img
                src={profileImage}
                alt=""
                className="mdashboard-profile-image"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            )}

            {profileInitial ? (
              <span className="mdashboard-profile-initial">
                {profileInitial}
              </span>
            ) : (
              <UserRound size={21} />
            )}
          </Link>
        </div>
      </header>

      {unauthorized && (
        <div className="mdashboard-alert mdashboard-alert-error">
          <strong>Session expired or unauthorized</strong>

          <p>
            The server rejected a dashboard request.
            Please sign in again.
          </p>

          <Link to="/">Go to login</Link>
        </div>
      )}

      {loadError && (
        <div className="mdashboard-alert">
          <p>{loadError}</p>

          <button
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      )}

      <section className="mdashboard-anatomy-section">
        <div className="mdashboard-section-heading">
          <div>
            <span className="mdashboard-section-label">
              HEALTH OVERVIEW
            </span>

            <h2>Your body map</h2>
          </div>

          <span className="mdashboard-heading-icon">
            <Activity size={20} />
          </span>
        </div>

        <div className="mdashboard-anatomy">
          <HumanBody3D
            highlightedRegions={highlightedRegions}
          />
        </div>

        <div className="mdashboard-anatomy-legend">
          <span className="mdashboard-anatomy-legend-dot" />

          <span>
            Red indicates an abnormality documented in an analyzed
            medical report.
          </span>
        </div>

        <p className="mdashboard-anatomy-caption">
          Your body map updates automatically using your analyzed
          medical records.
        </p>
      </section>

      <section className="mdashboard-stats">
        <div className="mdashboard-stat-card">
          <span className="mdashboard-stat-icon cyan">
            <FileText size={19} />
          </span>

          <div className="mdashboard-stat-info">
            <strong>{loading ? "—" : records.length}</strong>
            <span>Medical records</span>
          </div>
        </div>

        <div className="mdashboard-stat-card">
          <span className="mdashboard-stat-icon purple">
            <Pill size={19} />
          </span>

          <div className="mdashboard-stat-info">
            <strong>{loading ? "—" : medicines.length}</strong>
            <span>Medicines</span>
          </div>
        </div>

        <div className="mdashboard-stat-card">
          <span className="mdashboard-stat-icon blue">
            <CalendarDays size={19} />
          </span>

          <div className="mdashboard-stat-info">
            <strong>
              {loading ? "—" : upcomingAppointments.length}
            </strong>
            <span>Upcoming visits</span>
          </div>
        </div>
      </section>

      <section className="mdashboard-quick-section">
        <div className="mdashboard-section-heading">
          <div>
            <span className="mdashboard-section-label">
              QUICK ACCESS
            </span>

            <h2>Your health tools</h2>
          </div>
        </div>

        <div className="mdashboard-quick-links">
          <Link
            to="/medical-records"
            className="mdashboard-quick-card"
          >
            <span className="mdashboard-quick-icon records">
              <FileText size={20} />
            </span>
            <span>Medical records</span>
            <ChevronRight size={18} />
          </Link>

          <Link
            to="/medicines"
            className="mdashboard-quick-card"
          >
            <span className="mdashboard-quick-icon medicines">
              <Pill size={20} />
            </span>
            <span>Medicines</span>
            <ChevronRight size={18} />
          </Link>

          <Link
            to="/appointments"
            className="mdashboard-quick-card"
          >
            <span className="mdashboard-quick-icon appointments">
              <CalendarDays size={20} />
            </span>
            <span>Appointments</span>
            <ChevronRight size={18} />
          </Link>
        </div>
      </section>

      <section className="mdashboard-appointments-section">
        <div className="mdashboard-section-heading">
          <div>
            <span className="mdashboard-section-label">
              YOUR SCHEDULE
            </span>

            <h2>Upcoming appointments</h2>
          </div>

          <Link
            to="/appointments"
            className="mdashboard-view-all"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <div className="mdashboard-empty">
            <RefreshCw
              size={20}
              className="mdashboard-loading-icon"
            />
            <p>Loading appointments...</p>
          </div>
        ) : upcomingAppointments.length > 0 ? (
          <div className="mdashboard-appointment-list">
            {upcomingAppointments.map((appointment) => (
              <div
                className="mdashboard-appointment-card"
                key={appointment._id}
              >
                <div className="mdashboard-appointment-icon">
                  <CalendarDays size={20} />
                </div>

                <div className="mdashboard-appointment-info">
                  <strong>
                    {appointment.doctorName || "Doctor"}
                  </strong>

                  <span>
                    {appointment.specialty ||
                      "Medical appointment"}
                  </span>

                  <small>
                    {appointment.hospital ||
                      "Hospital not specified"}
                  </small>

                  <small className="mdashboard-appointment-date">
                    <Clock3 size={13} />
                    {formatDate(appointment.appointmentDate)}
                    {appointment.appointmentTime
                      ? ` · ${appointment.appointmentTime}`
                      : ""}
                  </small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mdashboard-empty">
            <CalendarDays size={24} />
            <p>No upcoming appointments</p>
            <Link to="/appointments">
              Manage appointments
            </Link>
          </div>
        )}
      </section>

      <Link
        to="/ai-assistant"
        className="mdashboard-ai-card"
      >
        <span className="mdashboard-ai-icon">
          <Sparkles size={23} />
        </span>

        <span className="mdashboard-ai-copy">
          <strong>Meet your AI health assistant</strong>

          <small>
            Get help understanding your health information.
          </small>
        </span>

        <ChevronRight size={20} />
      </Link>

      <button
        className="mdashboard-refresh"
        onClick={loadDashboard}
        disabled={loading}
      >
        <RefreshCw
          size={15}
          className={loading ? "mdashboard-loading-icon" : ""}
        />

        {loading ? "Refreshing..." : "Refresh dashboard"}
      </button>
    </main>
  );
}
