import { useEffect, useState } from "react";
function Header({ onMenuClick }) {
  const [adminName, setAdminName] = useState("Administrator");
  const [adminEmail, setAdminEmail] = useState("");

  const [notifications, setNotifications] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("cloudpilot-notifications") || "[]",
      );
    } catch {
      return [];
    }
  });

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length;

  useEffect(() => {
    const updateProfile = () => {
      try {
        const settings = JSON.parse(
          localStorage.getItem("cloudpilot-settings") || "{}",
        );

        setAdminName(settings.adminName || "Administrator");
        setAdminEmail(settings.email || "");
      } catch {
        setAdminName("Administrator");
        setAdminEmail("");
      }
    };

    updateProfile();

    window.addEventListener("cloudpilot-settings-updated", updateProfile);
    window.addEventListener("storage", updateProfile);

    return () => {
      window.removeEventListener("cloudpilot-settings-updated", updateProfile);
      window.removeEventListener("storage", updateProfile);
    };
  }, []);

  useEffect(() => {
    const addNotification = (event) => {
      try {
        const settings = JSON.parse(
          localStorage.getItem("cloudpilot-settings") || "{}",
        );

        if (settings.deploymentAlerts === false) return;

        const detail = event.detail || {};

        const notification = {
          id: Date.now(),
          title: detail.title || "CloudPilot notification",
          message: detail.message || "",
          type: detail.type || "info",
          createdAt: new Date().toLocaleString(),
          read: false,
        };

        setNotifications((previous) => {
          const updated = [notification, ...previous].slice(0, 50);

          localStorage.setItem(
            "cloudpilot-notifications",
            JSON.stringify(updated),
          );

          return updated;
        });
      } catch (error) {
        console.error("Could not save notification:", error);
      }
    };

    window.addEventListener("cloudpilot-notification", addNotification);

    return () => {
      window.removeEventListener("cloudpilot-notification", addNotification);
    };
  }, []);
  return (
    <header className="dashboard-topbar">
      <button
        type="button"
        className="menu-toggle"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
      >
        ☰
      </button>

      <div className="topbar-search">
        <input type="search" placeholder="Search infrastructure..." />
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="notification-button"
          aria-label={`Notifications (${unreadCount} unread)`}
          aria-expanded={notificationsOpen}
          onClick={() => setNotificationsOpen((open) => !open)}
        >
          ♧
          {unreadCount > 0 && (
            <span className="notification-badge">{unreadCount}</span>
          )}
        </button>
        {notificationsOpen && (
          <div className="notification-panel">
            <div className="notification-panel-header">
              <strong>Notifications</strong>

              <button
                type="button"
                onClick={() => {
                  const updated = notifications.map((notification) => ({
                    ...notification,
                    read: true,
                  }));

                  setNotifications(updated);
                  localStorage.setItem(
                    "cloudpilot-notifications",
                    JSON.stringify(updated),
                  );
                }}
              >
                Mark all read
              </button>
            </div>

            {notifications.length === 0 ? (
              <p className="notification-empty">No notifications yet.</p>
            ) : (
              <div className="notification-list">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`notification-item ${
                      notification.read ? "" : "notification-unread"
                    }`}
                  >
                    <strong>{notification.title}</strong>
                    <p>{notification.message}</p>
                    <small>{notification.createdAt}</small>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="user-profile">
          <div className="user-avatar">
            {adminName.trim().charAt(0).toUpperCase() || "A"}
          </div>
          <div className="user-details">
            <strong>{adminName}</strong>
            <span>{adminEmail || "CloudPilot Admin"}</span>{" "}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
