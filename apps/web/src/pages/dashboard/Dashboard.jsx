
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Activity,
  ArrowUpRight,
  Bell,
  BellRing,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  ClipboardList,
  Clock,
  FileText,
  HeartPulse,
  LogOut,
  Plus,
  Pill,
  ShieldCheck,
  Upload,
  UserRound,
  Headset,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import HumanBody3D from "../../components/body-map/HumanBody3D";
import NotificationPermission from "../../components/notifications/NotificationPermission";

import "./Dashboard.css";

const SYSTEM_NAMES = {
  skeleton: "Skeletal system",
  organs: "Organ system",
  muscles: "Muscular system",
  arteries: "Circulatory system",
  veins: "Circulatory system",
  nerves: "Nervous system",
  skin: "Integumentary system",
};

function shortText(value, fallback, max = 85) {
  if (!value || typeof value !== "string") return fallback;

  const text = value.replace(/\s+/g, " ").trim();

  if (text.length <= max) return text;

  const shortened = text.slice(0, max);
  const lastSpace = shortened.lastIndexOf(" ");

  return `${shortened.slice(
    0,
    lastSpace > 30 ? lastSpace : max
  ).trim()}…`;
}

function getAppointmentDateTime(appointment) {
  if (!appointment?.appointmentDate || !appointment?.appointmentTime) {
    return null;
  }

  const datePart = new Date(appointment.appointmentDate);

  if (Number.isNaN(datePart.getTime())) return null;

  const dateString = datePart.toISOString().slice(0, 10);

  const dateTime = new Date(
    `${dateString}T${appointment.appointmentTime}:00`
  );

  return Number.isNaN(dateTime.getTime()) ? null : dateTime;
}

function formatAppointmentDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatAppointmentTime(value) {
  if (!value) return "";

  const [hours, minutes] = value.split(":");

  if (hours === undefined || minutes === undefined) return value;

  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatNotificationDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getNotificationIcon(type) {
  switch (type) {
    case "Medicine":
      return <Pill size={17} />;

    case "Appointment":
      return <CalendarDays size={17} />;

    case "Record":
      return <FileText size={17} />;

    default:
      return <BellRing size={17} />;
  }
}

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [selectedRegion, setSelectedRegion] = useState(null);

  const [recordCount, setRecordCount] = useState(0);

  const [medicines, setMedicines] = useState([]);
  const [medicineCount, setMedicineCount] = useState(0);
  const [activeMedicineCount, setActiveMedicineCount] = useState(0);

  const [appointments, setAppointments] = useState([]);
  const [appointmentCount, setAppointmentCount] = useState(0);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const [dataLoading, setDataLoading] = useState(true);

  const seenNotificationIdsRef = useRef(new Set());
  const notificationsInitializedRef = useRef(false);

  const handleLogout = useCallback(() => {
    logout();
    navigate("/", { replace: true });
  }, [logout, navigate]);

  const handleUnauthorized = useCallback(
    (error) => {
      if (error.response?.status === 401) {
        handleLogout();
        return true;
      }

      return false;
    },
    [handleLogout]
  );

  const openMedicalRecords = () => navigate("/medical-records");
  const openMedicines = () => navigate("/medicines");
  const openAppointments = () => navigate("/appointments");
  const openProfile = () => navigate("/profile");

  // NOTIFICATIONS + AUTOMATIC DESKTOP ALERTS

  const fetchNotifications = useCallback(
    async (silent = false) => {
      try {
        if (!silent) {
          setNotificationLoading(true);
        }

        const response = await api.get("/notifications");

        const latestNotifications =
          response.data?.notifications || [];

        if (!notificationsInitializedRef.current) {
          latestNotifications.forEach((notification) => {
            if (notification._id) {
              seenNotificationIdsRef.current.add(notification._id);
            }
          });

          notificationsInitializedRef.current = true;
        } else {
          const newNotifications = latestNotifications.filter(
            (notification) =>
              notification._id &&
              !seenNotificationIdsRef.current.has(notification._id) &&
              !notification.isRead
          );

          latestNotifications.forEach((notification) => {
            if (notification._id) {
              seenNotificationIdsRef.current.add(notification._id);
            }
          });

          if (seenNotificationIdsRef.current.size > 500) {
            const ids = Array.from(
              seenNotificationIdsRef.current
            );

            seenNotificationIdsRef.current = new Set(
              ids.slice(-300)
            );
          }

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            newNotifications.forEach((notification) => {
              try {
                const desktopAlert = new Notification(
                  notification.title || "MediVault Reminder",
                  {
                    body:
                      notification.message ||
                      "You have a new health reminder.",
                    icon: "/favicon.ico",
                    tag: `medivault-${notification._id}`,
                  }
                );

                desktopAlert.onclick = () => {
                  window.focus();
                  desktopAlert.close();
                };
              } catch (notificationError) {
                console.error(
                  "Desktop notification error:",
                  notificationError
                );
              }
            });
          }
        }

        setNotifications(latestNotifications);
        setUnreadCount(response.data?.unreadCount || 0);
      } catch (error) {
        if (!handleUnauthorized(error)) {
          console.error("Notification loading error:", error);
        }
      } finally {
        if (!silent) {
          setNotificationLoading(false);
        }
      }
    },
    [handleUnauthorized]
  );

  const toggleNotifications = () => {
    const nextState = !showNotifications;
    setShowNotifications(nextState);

    if (nextState) {
      fetchNotifications();
    }
  };

  const markNotificationRead = async (notificationId) => {
    const notification = notifications.find(
      (item) => item._id === notificationId
    );

    if (!notification || notification.isRead) return;

    try {
      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      if (!handleUnauthorized(error)) {
        console.error("Mark notification read error:", error);
      }
    }
  };

  const markAllNotificationsRead = async () => {
    if (unreadCount === 0) return;

    try {
      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        console.error("Mark all notifications read error:", error);
      }
    }
  };

  const deleteNotification = async (notificationId) => {
    const deletedNotification = notifications.find(
      (item) => item._id === notificationId
    );

    try {
      await api.delete(`/notifications/${notificationId}`);

      setNotifications((previous) =>
        previous.filter((item) => item._id !== notificationId)
      );

      if (deletedNotification && !deletedNotification.isRead) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (error) {
      if (!handleUnauthorized(error)) {
        console.error("Delete notification error:", error);
      }
    }
  };

  // DASHBOARD DATA

  const fetchDashboardData = useCallback(async () => {
    try {
      setDataLoading(true);

      const [
        recordsResponse,
        medicinesResponse,
        appointmentsResponse,
      ] = await Promise.all([
        api.get("/records"),
        api.get("/medicines"),
        api.get("/appointments"),
      ]);

      const records = recordsResponse.data?.records || [];
      const medicineList = medicinesResponse.data?.medicines || [];
      const appointmentList =
        appointmentsResponse.data?.appointments || [];

      setRecordCount(records.length);

      setMedicines(medicineList);
      setMedicineCount(medicineList.length);

      setActiveMedicineCount(
        medicineList.filter(
          (medicine) => medicine.status === "Active"
        ).length
      );

      setAppointments(appointmentList);

      const now = new Date();

      const upcoming = appointmentList.filter((appointment) => {
        if (appointment.status !== "Upcoming") return false;

        const appointmentDateTime =
          getAppointmentDateTime(appointment);

        return appointmentDateTime && appointmentDateTime >= now;
      });

      setAppointmentCount(upcoming.length);
    } catch (error) {
      if (!handleUnauthorized(error)) {
        console.error("Dashboard data loading error:", error);
      }
    } finally {
      setDataLoading(false);
    }
  }, [handleUnauthorized]);

  // INITIAL LOAD + AUTOMATIC NOTIFICATION REFRESH

  useEffect(() => {
    fetchDashboardData();
    fetchNotifications();

    const notificationInterval = setInterval(() => {
      fetchNotifications(true);
    }, 30000);

    return () => {
      clearInterval(notificationInterval);
    };
  }, [fetchDashboardData, fetchNotifications]);

  const firstName = user?.fullName?.split(" ")[0] || "there";

  const selectedSystem = selectedRegion
    ? SYSTEM_NAMES[selectedRegion.layer] || "Human anatomy"
    : "";

  const displayedMedicines = medicines
    .filter((medicine) => medicine.status === "Active")
    .slice(0, 3);

  const displayedAppointments = appointments
    .filter((appointment) => {
      if (appointment.status !== "Upcoming") return false;

      const appointmentDateTime =
        getAppointmentDateTime(appointment);

      return appointmentDateTime && appointmentDateTime >= new Date();
    })
    .sort((a, b) => {
      return (
        getAppointmentDateTime(a) -
        getAppointmentDateTime(b)
      );
    })
    .slice(0, 3);

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <HeartPulse size={25} />
          </div>
          <span>MediVault</span>
        </div>

        <div className="sidebar-label">MAIN MENU</div>

        <nav className="side-nav">
          <a className="nav-link active" href="#overview">
            <Activity size={19} />
            Overview
          </a>

          <Link className="nav-link" to="/medical-records">
            <FileText size={19} />
            Medical Records
          </Link>

          <Link className="nav-link" to="/appointments">
            <CalendarDays size={19} />
            Appointments
          </Link>

          <Link className="nav-link" to="/medicines">
            <Pill size={19} />
            Medicines
          </Link>

          <Link className="nav-link" to="/profile">
            <UserRound size={19} />
            Profile & Settings
          </Link>

          <Link className="nav-link" to="/ai-assistant">
            <Headset size={19} />
            Help & Support
          </Link>
        </nav>

        <div className="sidebar-label tools-label">
          YOUR HEALTH
        </div>

        <div className="health-tip">
          <ShieldCheck size={23} />
          <strong>Your records, your control.</strong>
          <p>
            Your health information stays under your control.
          </p>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={18} />
          Log out
        </button>
      </aside>

      {/* MAIN DASHBOARD */}

      <main className="dashboard-main" id="overview">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">
              YOUR PERSONAL HEALTH SPACE
            </p>

            <h1>Welcome back, {firstName}!</h1>

            <p className="header-subtitle">
              Here's an overview of your health information.
            </p>
          </div>

          <div className="header-actions">
            <Link
              to="/ai-assistant"
              className="header-support-link"
            >
              <Headset size={18} />
              <span>Help & Support</span>
            </Link>

            {/* NOTIFICATION BELL */}

            <div className="notification-wrapper">
              <button
                type="button"
                className={`icon-button notification-bell ${
                  showNotifications ? "notification-active" : ""
                }`}
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={showNotifications}
                aria-haspopup="dialog"
                onClick={toggleNotifications}
              >
                <Bell size={20} />

                {unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div
                  className="notification-dropdown"
                  role="dialog"
                  aria-label="Notifications"
                >
                  <div className="notification-dropdown-header">
                    <div>
                      <h3>Notifications</h3>
                      <p>
                        {unreadCount > 0
                          ? `${unreadCount} unread notifications`
                          : "You're all caught up"}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="notification-close"
                      onClick={() => setShowNotifications(false)}
                      aria-label="Close notifications"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="mark-all-read"
                      onClick={markAllNotificationsRead}
                    >
                      <CheckCheck size={15} />
                      Mark all as read
                    </button>
                  )}

                  <div className="notification-list">
                    {notificationLoading ? (
                      <div className="notification-empty">
                        Loading notifications...
                      </div>
                    ) : notifications.length > 0 ? (
                      notifications.slice(0, 10).map((notification) => (
                        <div
                          className={`notification-item ${
                            !notification.isRead ? "unread" : ""
                          }`}
                          key={notification._id}
                        >
                          <div className="notification-item-icon">
                            {getNotificationIcon(notification.type)}
                          </div>

                          <div className="notification-item-content">
                            <strong>{notification.title}</strong>

                            <p>{notification.message}</p>

                            <small>
                              {formatNotificationDate(
                                notification.createdAt
                              )}
                            </small>

                            {!notification.isRead && (
                              <button
                                type="button"
                                className="notification-read-action"
                                onClick={() =>
                                  markNotificationRead(
                                    notification._id
                                  )
                                }
                              >
                                Mark as read
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            className="notification-delete"
                            onClick={() =>
                              deleteNotification(notification._id)
                            }
                            aria-label="Delete notification"
                            title="Delete notification"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="notification-empty">
                        <Bell size={28} />
                        <strong>No notifications yet</strong>
                        <span>
                          Your health updates will appear here.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className="profile-chip"
              onClick={openProfile}
              title="Open Profile & Settings"
            >
              <div className="avatar">
                <UserRound size={20} />
              </div>

              <div>
                <strong>
                  {user?.fullName || "MediVault User"}
                </strong>
                <span>Personal Account</span>
              </div>
            </button>
          </div>
        </header>

        {/* TWO COLUMN DASHBOARD */}

        <div className="dashboard-body-layout">
          <aside className="dashboard-anatomy-column">
            <section className="compact-health-map">
              <div className="compact-map-grid">
                <div className="compact-body-viewer">
                  <HumanBody3D
                    onSelectRegion={setSelectedRegion}
                  />
                </div>

                <div className="compact-body-details">
                  <div className="body-details-icon">
                    <Activity size={22} />
                  </div>

                  <span className="body-details-label">
                    SELECTED ANATOMICAL STRUCTURE
                  </span>

                  <h3>
                    {selectedRegion?.name || "No structure selected"}
                  </h3>

                  {selectedRegion ? (
                    <ul className="selected-anatomy-points">
                      <li>
                        <strong>System:</strong>{" "}
                        {selectedSystem}
                      </li>

                      <li>
                        <strong>Location:</strong>{" "}
                        {shortText(
                          selectedRegion.location,
                          "Not available"
                        )}
                      </li>

                      <li>
                        <strong>Function:</strong>{" "}
                        {shortText(
                          selectedRegion.function,
                          "Information not available"
                        )}
                      </li>
                    </ul>
                  ) : (
                    <p className="anatomy-hint">
                      Rotate, zoom and select a body structure.
                    </p>
                  )}
                </div>
              </div>
            </section>
          </aside>

          <div className="dashboard-normal-column">
            {/* WELCOME BANNER */}

            <section className="welcome-banner">
              <div className="banner-content">
                <span className="banner-tag">
                  MEDIVAULT HEALTH HUB
                </span>

                <h2>
                  Your health journey, all in one place.
                </h2>

                <p>
                  Keep your medical records organized and access
                  your health information whenever you need it.
                </p>

                <button
                  type="button"
                  className="banner-button"
                  onClick={openMedicalRecords}
                >
                  Explore your records
                  <ArrowUpRight size={17} />
                </button>
              </div>

              <div className="banner-graphic">
                <div className="banner-circle">
                  <HeartPulse size={76} strokeWidth={1.4} />
                </div>

                <div className="banner-mini-card">
                  <ShieldCheck size={18} />
                  <span>Health records, organized</span>
                </div>
              </div>
            </section>

            {/* STATISTICS */}

            <section className="stats-grid">
              <div
                className="stat-card"
                onClick={openMedicalRecords}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openMedicalRecords();
                  }
                }}
              >
                <div className="stat-icon blue">
                  <FileText size={21} />
                </div>

                <span className="stat-label">
                  Medical Records
                </span>
                <strong>{dataLoading ? "..." : recordCount}</strong>
                <small>Documents stored</small>
              </div>

              <div
                className="stat-card"
                role="button"
                tabIndex={0}
                onClick={openAppointments}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openAppointments();
                  }
                }}
              >
                <div className="stat-icon purple">
                  <CalendarDays size={21} />
                </div>

                <span className="stat-label">
                  Appointments
                </span>

                <strong>
                  {dataLoading ? "..." : appointmentCount}
                </strong>

                <small>Upcoming appointments</small>
              </div>

              <div
                className="stat-card"
                role="button"
                tabIndex={0}
                onClick={openMedicines}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openMedicines();
                  }
                }}
              >
                <div className="stat-icon teal">
                  <Pill size={21} />
                </div>

                <span className="stat-label">Medicines</span>

                <strong>
                  {dataLoading ? "..." : medicineCount}
                </strong>

                <small>
                  {dataLoading
                    ? "Loading..."
                    : `${activeMedicineCount} active medicines`}
                </small>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">
                  <Activity size={21} />
                </div>

                <span className="stat-label">
                  Health Activity
                </span>
                <strong>--</strong>
                <small>Tracking not started</small>
              </div>
            </section>

            {/* DASHBOARD CONTENT */}

            <div className="dashboard-content-grid">
              {/* MEDICAL RECORDS */}

              <section className="content-panel" id="records">
                <div className="panel-heading">
                  <div>
                    <h3>Medical Records</h3>
                    <p>
                      Your reports and prescriptions in one place.
                    </p>
                  </div>

                  <Link
                    className="text-action"
                    to="/medical-records"
                  >
                    View all
                    <ChevronRight size={17} />
                  </Link>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">
                    <FileText size={30} />
                  </div>

                  <h4>
                    {recordCount > 0
                      ? `${recordCount} medical records stored`
                      : "Manage your medical records"}
                  </h4>

                  <p>
                    {recordCount > 0
                      ? "Your uploaded reports and prescriptions are available in your medical library."
                      : "Upload reports, prescriptions and other medical documents to your personal health library."}
                  </p>

                  <button
                    type="button"
                    className="primary-button"
                    onClick={openMedicalRecords}
                  >
                    <Upload size={17} />
                    {recordCount > 0
                      ? "View your records"
                      : "Upload a record"}
                  </button>
                </div>
              </section>

              {/* QUICK ACTIONS */}

              <section className="content-panel quick-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Quick Actions</h3>
                    <p>Manage your health information.</p>
                  </div>
                </div>

                <button
                  type="button"
                  className="quick-action"
                  onClick={openMedicalRecords}
                >
                  <div className="quick-icon blue">
                    <Upload size={20} />
                  </div>

                  <span>
                    <strong>Upload medical record</strong>
                    <small>Add reports and prescriptions</small>
                  </span>

                  <Plus size={18} />
                </button>

                <button
                  type="button"
                  className="quick-action"
                  onClick={openAppointments}
                >
                  <div className="quick-icon purple">
                    <CalendarDays size={20} />
                  </div>

                  <span>
                    <strong>Add appointment</strong>
                    <small>Keep track of doctor visits</small>
                  </span>

                  <Plus size={18} />
                </button>

                <button
                  type="button"
                  className="quick-action"
                  onClick={openMedicines}
                >
                  <div className="quick-icon teal">
                    <Pill size={20} />
                  </div>

                  <span>
                    <strong>Add medicine</strong>
                    <small>Organize your medicines</small>
                  </span>

                  <Plus size={18} />
                </button>
              </section>

              {/* APPOINTMENTS */}

              <section
                className="content-panel"
                id="appointments"
              >
                <div className="panel-heading">
                  <div>
                    <h3>Upcoming Appointments</h3>
                    <p>Your scheduled doctor visits.</p>
                  </div>

                  <Link
                    to="/appointments"
                    className="text-action"
                  >
                    View all
                    <ChevronRight size={17} />
                  </Link>
                </div>

                {dataLoading ? (
                  <div className="simple-empty">
                    <Clock size={25} />
                    <span>Loading appointments...</span>
                  </div>
                ) : displayedAppointments.length > 0 ? (
                  <div className="dashboard-appointment-list">
                    {displayedAppointments.map((appointment) => (
                      <div
                        className="dashboard-appointment-item"
                        key={appointment._id}
                      >
                        <div className="dashboard-appointment-icon">
                          <Stethoscope size={19} />
                        </div>

                        <div className="dashboard-appointment-info">
                          <strong>
                            Dr. {appointment.doctorName}
                          </strong>

                          <small>
                            {appointment.specialty ||
                              "Medical consultation"}
                          </small>

                          <small className="dashboard-appointment-meta">
                            <CalendarDays size={12} />
                            {formatAppointmentDate(
                              appointment.appointmentDate
                            )}
                            <Clock size={12} />
                            {formatAppointmentTime(
                              appointment.appointmentTime
                            )}
                          </small>

                          <small className="dashboard-appointment-hospital">
                            {appointment.hospital}
                          </small>
                        </div>

                        <span className="dashboard-appointment-status">
                          Upcoming
                        </span>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="dashboard-view-appointments"
                      onClick={openAppointments}
                    >
                      Manage appointments
                      <ChevronRight size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="simple-empty">
                    <CalendarDays size={25} />

                    <span>No upcoming appointments</span>

                    <button
                      type="button"
                      className="dashboard-add-medicine"
                      onClick={openAppointments}
                    >
                      <Plus size={15} />
                      Add appointment
                    </button>
                  </div>
                )}
              </section>

              {/* MEDICINES */}

              <section
                className="content-panel"
                id="medicines"
              >
                <div className="panel-heading">
                  <div>
                    <h3>My Medicines</h3>
                    <p>
                      {activeMedicineCount > 0
                        ? `${activeMedicineCount} active medicines`
                        : "Keep your medicine information handy."}
                    </p>
                  </div>

                  <Link
                    to="/medicines"
                    className="text-action"
                  >
                    View all
                    <ChevronRight size={17} />
                  </Link>
                </div>

                {dataLoading ? (
                  <div className="simple-empty">
                    <Clock size={25} />
                    <span>Loading medicines...</span>
                  </div>
                ) : displayedMedicines.length > 0 ? (
                  <div className="dashboard-medicine-list">
                    {displayedMedicines.map((medicine) => (
                      <div
                        className="dashboard-medicine-item"
                        key={medicine._id}
                      >
                        <div className="quick-icon teal">
                          <Pill size={19} />
                        </div>

                        <div className="dashboard-medicine-info">
                          <strong>{medicine.name}</strong>
                          <small>
                            {medicine.dosage} · {medicine.frequency}
                          </small>
                        </div>

                        <span className="dashboard-medicine-status">
                          Active
                        </span>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="dashboard-view-medicines"
                      onClick={openMedicines}
                    >
                      Manage all medicines
                      <ChevronRight size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="simple-empty">
                    <ClipboardList size={25} />
                    <span>No active medicines added yet</span>

                    <button
                      type="button"
                      className="dashboard-add-medicine"
                      onClick={openMedicines}
                    >
                      <Plus size={15} />
                      Add medicine
                    </button>
                  </div>
                )}
              </section>
            </div>

            {/* DESKTOP NOTIFICATION SETTINGS */}

            <NotificationPermission />

            {/* FOOTER */}

            <footer className="dashboard-footer">
              MediVault · Your Health. Your Records. Your Control.
            </footer>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
