function Logs() {
  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>System Logs</h1>
        <p>View and monitor activity across your infrastructure.</p>
      </div>

      <section className="metrics-grid">
        <div className="metric-card">
          <p>Total Events</p>
          <h2>1,284</h2>
          <span>Recorded events</span>
        </div>

        <div className="metric-card">
          <p>Information</p>
          <h2>1,120</h2>
          <span>Normal system activity</span>
        </div>

        <div className="metric-card">
          <p>Warnings</p>
          <h2>142</h2>
          <span>Events to review</span>
        </div>

        <div className="metric-card">
          <p>Errors</p>
          <h2>22</h2>
          <span>Require investigation</span>
        </div>
      </section>
    </div>
  );
}

export default Logs;
