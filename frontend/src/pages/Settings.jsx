function Settings() {
  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>Settings</h1>
        <p>Manage your CloudPilot workspace preferences.</p>
      </div>

      <section className="metrics-grid">
        <div className="metric-card">
          <p>Account</p>
          <h2>Admin</h2>
          <span>Administrator profile</span>
        </div>

        <div className="metric-card">
          <p>Notifications</p>
          <h2>Enabled</h2>
          <span>System alerts</span>
        </div>

        <div className="metric-card">
          <p>Environment</p>
          <h2>Production</h2>
          <span>Workspace environment</span>
        </div>

        <div className="metric-card">
          <p>Platform</p>
          <h2>CloudPilot</h2>
          <span>Workspace configuration</span>
        </div>
      </section>
    </div>
  );
}

export default Settings;
