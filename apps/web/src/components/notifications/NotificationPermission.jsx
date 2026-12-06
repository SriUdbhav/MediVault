
import { useEffect, useState } from "react";
import { Bell, BellOff, CheckCircle2, ShieldAlert } from "lucide-react";

function NotificationPermission() {
  const [permission, setPermission] = useState(
    typeof window !== "undefined" &&
    "Notification" in window
      ? Notification.permission
      : "unsupported"
  );

  const requestPermission = async () => {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
    } catch (error) {
      console.error("Notification permission error:", error);
    }
  };

  const sendTestNotification = () => {
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const notification = new Notification("MediVault", {
      body: "Desktop notifications are enabled successfully!",
      icon: "/favicon.ico",
      tag: "medivault-test",
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  };

  useEffect(() => {
    if (!("Notification" in window)) {
      setPermission("unsupported");
    }
  }, []);

  return (
    <div className="notification-permission-card">
      <div className="notification-permission-icon">
        {permission === "granted" ? (
          <Bell size={22} />
        ) : permission === "denied" ? (
          <BellOff size={22} />
        ) : (
          <ShieldAlert size={22} />
        )}
      </div>

      <div className="notification-permission-content">
        <h3>Desktop Notifications</h3>

        <p>
          Receive MediVault reminder alerts on your desktop
          while your browser is running.
        </p>

        {permission === "granted" && (
          <span className="notification-permission-status success">
            <CheckCircle2 size={15} />
            Notifications enabled
          </span>
        )}

        {permission === "denied" && (
          <span className="notification-permission-status error">
            Notifications blocked. Allow them in your browser
            site settings.
          </span>
        )}

        {permission === "unsupported" && (
          <span className="notification-permission-status error">
            Your browser does not support desktop notifications.
          </span>
        )}

        <div className="notification-permission-actions">
          {permission === "default" && (
            <button type="button" onClick={requestPermission}>
              Enable notifications
            </button>
          )}

          {permission === "granted" && (
            <button type="button" onClick={sendTestNotification}>
              Send test notification
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default NotificationPermission;
