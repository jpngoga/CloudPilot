import { NavLink } from "react-router-dom";

function Sidebar({ isOpen, onClose }) {
  return (
    <aside className={`dashboard-sidebar ${isOpen ? "sidebar-open" : ""}`}>
      <div className="dashboard-brand">
        <div className="brand-icon">C</div>
        <span>CloudPilot</span>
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
