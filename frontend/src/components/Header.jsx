function Header({ onMenuClick }) {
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
          aria-label="Notifications"
        >
          ♧
        </button>

        <div className="user-profile">
          <div className="user-avatar">B</div>

          <div className="user-details">
            <strong>Administrator</strong>
            <span>CloudPilot Admin</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
