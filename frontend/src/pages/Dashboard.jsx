import "./Dashboard.css";
function Dashboard() {
  return (
    <div className="dashboard-page">
      {/* PAGE HEADING */}
      <div className="page-heading dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">CLOUDPILOT / WORKSPACE</span>
          <h1>Infrastructure Overview</h1>
          <p>Monitor your infrastructure, deployments and system health.</p>
        </div>

        <button className="refresh-button" type="button">
          ↻ Refresh
        </button>
      </div>

      {/* KPI CARDS */}
      <section className="metrics-grid dashboard-metrics">
        <div className="metric-card">
          <div className="metric-top">
            <p>CPU Usage</p>
            <span className="metric-icon">⌁</span>
          </div>
          <h2>42.8%</h2>
          <span className="metric-positive">Normal utilization</span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>Memory Usage</p>
            <span className="metric-icon">▤</span>
          </div>
          <h2>68.2%</h2>
          <span className="metric-positive">Within limits</span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>Server Uptime</p>
            <span className="metric-icon">◷</span>
          </div>
          <h2>99.9%</h2>
          <span className="metric-positive">Last 30 days</span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>Deployments</p>
            <span className="metric-icon">⇧</span>
          </div>
          <h2>12</h2>
          <span className="metric-positive">Across environments</span>
        </div>
      </section>

      {/* PERFORMANCE AND SYSTEM HEALTH */}
      <section className="dashboard-panels">
        <div className="dashboard-panel performance-panel">
          <div className="panel-heading">
            <div>
              <h3>Resource Performance</h3>
              <p>CPU utilization over time</p>
            </div>
            <span className="panel-period">Last 24 hours</span>
          </div>

          <div className="performance-chart">
            <div className="chart-y-labels">
              <span>100%</span>
              <span>75%</span>
              <span>50%</span>
              <span>25%</span>
              <span>0%</span>
            </div>

            <div className="chart-area">
              <div className="chart-grid-lines">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>

              <svg
                viewBox="0 0 600 200"
                preserveAspectRatio="none"
                className="performance-svg"
              >
                <defs>
                  <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#83ADD7" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#83ADD7" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <polygon
                  points="0,145 50,125 100,140 150,95 200,115 250,80 300,105 350,65 400,90 450,55 500,80 550,45 600,65 600,200 0,200"
                  fill="url(#chartFill)"
                />

                <polyline
                  points="0,145 50,125 100,140 150,95 200,115 250,80 300,105 350,65 400,90 450,55 500,80 550,45 600,65"
                  fill="none"
                  stroke="#01346B"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <div className="chart-x-labels">
            <span>00:00</span>
            <span>04:00</span>
            <span>08:00</span>
            <span>12:00</span>
            <span>16:00</span>
            <span>20:00</span>
          </div>

          <p className="demo-disclaimer">
            Illustrative performance data — not connected to live monitoring.
          </p>
        </div>

        <div className="dashboard-panel health-panel">
          <div className="panel-heading">
            <div>
              <h3>Infrastructure Health</h3>
              <p>Server availability</p>
            </div>
          </div>

          <div className="health-summary">
            <div className="health-number">7/8</div>
            <span>Servers online</span>
          </div>

          <div className="health-progress">
            <div></div>
          </div>

          <div className="health-item">
            <span className="health-indicator online"></span>
            <span>Online servers</span>
            <strong>7</strong>
          </div>

          <div className="health-item">
            <span className="health-indicator offline"></span>
            <span>Offline servers</span>
            <strong>1</strong>
          </div>

          <div className="health-item">
            <span className="health-indicator warning"></span>
            <span>Warnings</span>
            <strong>2</strong>
          </div>
        </div>
      </section>

      {/* DEPLOYMENTS AND ACTIVITY */}
      <section className="dashboard-panels lower-panels">
        <div className="dashboard-panel deployments-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Deployments</h3>
              <p>Latest application releases</p>
            </div>
            <span className="panel-link">View all →</span>
          </div>

          <div className="deployment-list">
            <div className="deployment-row">
              <div className="deployment-info">
                <strong>CloudPilot API</strong>
                <span>Production · v2.4.1</span>
              </div>
              <span className="deployment-status success">Successful</span>
            </div>

            <div className="deployment-row">
              <div className="deployment-info">
                <strong>Frontend Dashboard</strong>
                <span>Staging · v1.8.0</span>
              </div>
              <span className="deployment-status success">Successful</span>
            </div>

            <div className="deployment-row">
              <div className="deployment-info">
                <strong>Authentication Service</strong>
                <span>Production · v1.2.3</span>
              </div>
              <span className="deployment-status pending">Pending</span>
            </div>

            <div className="deployment-row">
              <div className="deployment-info">
                <strong>Monitoring Worker</strong>
                <span>Development · v1.0.5</span>
              </div>
              <span className="deployment-status failed">Failed</span>
            </div>
          </div>
        </div>

        <div className="dashboard-panel activity-panel">
          <div className="panel-heading">
            <div>
              <h3>System Activity</h3>
              <p>Recent infrastructure events</p>
            </div>
          </div>

          <div className="activity-list">
            <div className="activity-item">
              <span className="activity-dot activity-success"></span>
              <div>
                <strong>Deployment completed</strong>
                <p>CloudPilot API deployed successfully</p>
                <span>10 minutes ago</span>
              </div>
            </div>

            <div className="activity-item">
              <span className="activity-dot activity-warning"></span>
              <div>
                <strong>High memory usage</strong>
                <p>Production server memory above threshold</p>
                <span>32 minutes ago</span>
              </div>
            </div>

            <div className="activity-item">
              <span className="activity-dot activity-error"></span>
              <div>
                <strong>Container stopped</strong>
                <p>Monitoring worker encountered an error</p>
                <span>1 hour ago</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
