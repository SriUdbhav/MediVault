
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  Clock3,
  FileText,
  Pill,
  RefreshCw,
  ShieldCheck,
  Trash2,
  CircleCheck,
  AlertCircle,
} from "lucide-react";

import api from "../../../services/api";
import "./MobileNotifications.css";

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const getNotificationIcon = (type) => {
  switch (type) {
    case "Medicine":
      return Pill;
    case "Appointment":
      return CalendarDays;
    case "Record":
      return FileText;
    default:
      return ShieldCheck;
  }
};

export default function MobileNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [activeAction, setActiveAction] = useState("");

  const loadNotifications = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setRefreshing(true);
    }

    try {
      const response = await api.get("/notifications");

      const data = response.data;

      setNotifications(
        Array.isArray(data?.notifications)
          ? data.notifications
          : []
      );

      setError("");
    } catch (err) {
      if (err.response?.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else {
        setError("Unable to load notifications. Please try again.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    const interval = setInterval(() => {
      loadNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadNotifications]);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const handleMarkRead = async (id) => {
    setActiveAction(id);
    setActionError("");

    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === id
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch {
      setActionError("Unable to mark notification as read.");
    } finally {
      setActiveAction("");
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;

    setActiveAction("all");
    setActionError("");

    try {
      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );
    } catch {
      setActionError("Unable to mark all notifications as read.");
    } finally {
      setActiveAction("");
    }
  };

  const handleDelete = async (id) => {
    setActiveAction(id);
    setActionError("");

    try {
      await api.delete(`/notifications/${id}`);

      setNotifications((previous) =>
        previous.filter((notification) => notification._id !== id)
      );
    } catch {
      setActionError("Unable to delete notification.");
    } finally {
      setActiveAction("");
    }
  };

  return (
    <main className="mn-page">
      <header className="mn-header">
        <div className="mn-heading-content">
          <span className="mn-eyebrow">MEDIVAULT</span>

          <h1>Notifications</h1>

          <p>
            Stay updated about your health and reminders.
          </p>
        </div>

        <button
          className="mn-refresh-button"
          type="button"
          onClick={() => loadNotifications(true)}
          disabled={refreshing}
          aria-label="Refresh notifications"
        >
          <RefreshCw
            size={19}
            className={refreshing ? "mn-spin" : ""}
          />
        </button>
      </header>

      <section className="mn-summary">
        <div className="mn-summary-icon">
          <Bell size={22} />
        </div>

        <div className="mn-summary-info">
          <strong>{unreadCount}</strong>
          <span>
            {unreadCount === 1
              ? "Unread notification"
              : "Unread notifications"}
          </span>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            className="mn-mark-all"
            onClick={handleMarkAllRead}
            disabled={activeAction !== ""}
          >
            <CheckCheck size={16} />
            <span>Mark all read</span>
          </button>
        )}
      </section>

      {actionError && (
        <div className="mn-error-message">
          <AlertCircle size={17} />
          <span>{actionError}</span>
        </div>
      )}

      {error && (
        <div className="mn-error-state">
          <AlertCircle size={25} />
          <strong>Something went wrong</strong>
          <p>{error}</p>

          <button
            type="button"
            onClick={() => loadNotifications(true)}
            disabled={refreshing}
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      )}

      {!error && loading ? (
        <div className="mn-loading">
          <RefreshCw size={22} className="mn-spin" />
          <p>Loading notifications...</p>
        </div>
      ) : !error && notifications.length === 0 ? (
        <div className="mn-empty">
          <div className="mn-empty-icon">
            <Bell size={30} />
          </div>

          <h2>You're all caught up</h2>

          <p>
            You don't have any notifications yet.
            We'll keep you updated here.
          </p>
        </div>
      ) : !error ? (
        <section className="mn-list">
          <div className="mn-list-heading">
            <h2>Recent activity</h2>
            <span>{notifications.length} notifications</span>
          </div>

          {notifications.map((notification) => {
            const Icon = getNotificationIcon(notification.type);
            const isBusy =
              activeAction === notification._id ||
              activeAction === "all";

            return (
              <article
                key={notification._id}
                className={`mn-card ${
                  notification.isRead ? "mn-card-read" : "mn-card-unread"
                }`}
              >
                <div className={`mn-type-icon mn-type-${String(
                  notification.type || "System"
                ).toLowerCase()}`}>
                  <Icon size={21} />
                </div>

                <div className="mn-card-content">
                  <div className="mn-card-title-row">
                    <h3>{notification.title}</h3>

                    {!notification.isRead && (
                      <span
                        className="mn-unread-dot"
                        aria-label="Unread"
                      />
                    )}
                  </div>

                  <p>{notification.message}</p>

                  <div className="mn-card-meta">
                    <span className="mn-date">
                      <Clock3 size={13} />
                      {formatDate(notification.createdAt)}
                    </span>

                    <span className="mn-type-label">
                      {notification.type || "System"}
                    </span>
                  </div>

                  {notification.deliveryStatus &&
                    notification.deliveryStatus !== "Sent" && (
                      <span className="mn-delivery-status">
                        Delivery: {notification.deliveryStatus}
                      </span>
                    )}

                  <div className="mn-card-actions">
                    {!notification.isRead && (
                      <button
                        type="button"
                        className="mn-read-button"
                        onClick={() =>
                          handleMarkRead(notification._id)
                        }
                        disabled={isBusy}
                      >
                        <Check size={15} />
                        Mark as read
                      </button>
                    )}

                    {notification.isRead && (
                      <span className="mn-read-label">
                        <CircleCheck size={14} />
                        Read
                      </span>
                    )}

                    <button
                      type="button"
                      className="mn-delete-button"
                      onClick={() =>
                        handleDelete(notification._id)
                      }
                      disabled={isBusy}
                      aria-label={`Delete ${notification.title}`}
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : null}

      <p className="mn-footer-note">
        <ShieldCheck size={14} />
        Your health notifications are private and secure.
      </p>
    </main>
  );
}
