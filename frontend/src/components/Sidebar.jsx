import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
function Sidebar({ isOpen, onClose }) {
  const [workspaceName, setWorkspaceName] = useState(() => {
    try {
      const settings = JSON.parse(
        localStorage.getItem("cloudpilot-settings") || "{}",
      );

      return settings.workspaceName || "CloudPilot";
    } catch {
      return "CloudPilot";
    }
  });

  useEffect(() => {
    const updateWorkspaceName = () => {
      try {
        const settings = JSON.parse(
          localStorage.getItem("cloudpilot-settings") || "{}",
        );

        setWorkspaceName(settings.workspaceName || "CloudPilot");
      } catch {
        setWorkspaceName("CloudPilot");
      }
    };

    window.addEventListener("cloudpilot-settings-updated", updateWorkspaceName);
    window.addEventListener("storage", updateWorkspaceName);

    return () => {
      window.removeEventListener(
        "cloudpilot-settings-updated",
        updateWorkspaceName,
      );
      window.removeEventListener("storage", updateWorkspaceName);
    };
  }, []);
  return (
    <aside className={`dashboard-sidebar ${isOpen ? "sidebar-open" : ""}`}>
      <div className="dashboard-brand">
        <div className="brand-icon">
          {workspaceName.trim().charAt(0).toUpperCase()}
        </div>{" "}
        <span>{workspaceName}</span>{" "}
      </div>

      <nav className="dashboard-navigation">
        <p className="navigation-label">WORKSPACE</p>

        <NavLink to="/dashboard" className="navigation-item" onClick={onClose}>
          Overview
        </NavLink>

        <p className="navigation-label">INFRASTRUCTURE</p>

        <NavLink
          to="/deployments"
          className="navigation-item"
          onClick={onClose}
        >
          Deployments
        </NavLink>

        <NavLink
          to="/infrastructure"
          className="navigation-item"
          onClick={onClose}
        >
          Infrastructure
        </NavLink>

        <NavLink to="/containers" className="navigation-item" onClick={onClose}>
          Containers
        </NavLink>

        <p className="navigation-label">MANAGEMENT</p>

        <NavLink to="/logs" className="navigation-item" onClick={onClose}>
          Logs
        </NavLink>

        <NavLink to="/settings" className="navigation-item" onClick={onClose}>
          Settings
        </NavLink>
      </nav>
    </aside>
  );
}

export default Sidebar;
