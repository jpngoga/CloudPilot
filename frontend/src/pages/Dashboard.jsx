import { apiFetch } from "../lib/api";
import { useState, useEffect } from "react";
import "./Dashboard.css";
function Dashboard() {
  const [containers, setContainers] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [cpuHistory, setCpuHistory] = useState([]);
  const [currentCpu, setCurrentCpu] = useState(0);
  const [apiStats, setApiStats] = useState(null);
  const [storageStats, setStorageStats] = useState(null);

  const fetchContainers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch("http://localhost:8000/containers");

      if (!response.ok) {
        throw new Error("Failed to fetch containers");
      }

      const data = await response.json();
      setContainers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchHealth = async () => {
    try {
      const response = await apiFetch("http://localhost:8000/health");

      if (!response.ok) {
        throw new Error("Failed to fetch health status");
      }

      const data = await response.json();
      setHealth(data);
    } catch (err) {
      console.error("Health monitoring error:", err.message);
      setHealth(null);
    }
  };

  const fetchApiStats = async () => {
    try {
      const response = await apiFetch(
        "http://localhost:8000/infrastructure/api/stats",
      );

      if (!response.ok) {
        throw new Error("Failed to fetch API statistics");
      }

      const data = await response.json();
      setApiStats(data);
    } catch (err) {
      console.error("API statistics error:", err.message);
      setApiStats(null);
    }
  };

  const fetchStorageStats = async () => {
    try {
      const response = await apiFetch(
        "http://localhost:8000/infrastructure/database/stats",
      );

      if (!response.ok) {
        throw new Error("Failed to fetch storage statistics");
      }

      const data = await response.json();
      setStorageStats(data);
    } catch (err) {
      console.error("Storage monitoring error:", err.message);
      setStorageStats(null);
    }
  };
  const fetchCpuStats = async () => {
    if (containers.length === 0) return;

    const running = containers.filter(
      (container) => container.status === "running",
    );

    if (running.length === 0) return;

    try {
      const response = await apiFetch(
        `http://localhost:8000/containers/${running[0].id}/stats`,
      );

      if (!response.ok) {
        throw new Error("Failed to fetch CPU statistics");
      }

      const data = await response.json();

      setCurrentCpu(data.cpu_percent);

      setCpuHistory((previous) => [...previous.slice(-11), data.cpu_percent]);
    } catch (err) {
      console.error("CPU monitoring error:", err.message);
    }
  };
  useEffect(() => {
    fetchContainers();
    fetchHealth();
    fetchApiStats();
    fetchStorageStats();

    const healthInterval = setInterval(fetchHealth, 10000);
    const statsInterval = setInterval(fetchApiStats, 5000);
    const storageInterval = setInterval(fetchStorageStats, 10000);

    return () => {
      clearInterval(healthInterval);
      clearInterval(statsInterval);
      clearInterval(storageInterval);
    };
  }, []);

  useEffect(() => {
    if (containers.length === 0) return;

    fetchCpuStats();

    const interval = setInterval(fetchCpuStats, 5000);

    return () => clearInterval(interval);
  }, [containers]);

  const totalContainers = containers.length;

  const runningContainers = containers.filter(
    (container) => container.status === "running",
  ).length;

  const notRunningContainers = containers.filter(
    (container) => container.status !== "running",
  ).length;
  const cpuChartPoints = cpuHistory
    .map((value, index) => {
      const x =
        cpuHistory.length === 1 ? 0 : (index / (cpuHistory.length - 1)) * 600;

      const y = 200 - (Math.min(value, 100) / 100) * 200;

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="dashboard-page">
      {/* PAGE HEADING */}
      <div className="page-heading dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">CLOUDPILOT / WORKSPACE</span>
          <h1>Infrastructure Overview</h1>
          <p>Monitor your infrastructure, deployments and system health.</p>
        </div>

        <button
          className="refresh-button"
          onClick={fetchContainers}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* API CARDS */}
      <section className="metrics-grid dashboard-metrics">
        <div className="metric-card">
          <div className="metric-top">
            <p>Managed Containers</p>
            <span className="metric-icon">⌁</span>
          </div>
          <h2>{totalContainers}</h2>{" "}
          <span className="metric-positive">
            <p>Containers monitored by CloudPilot</p>
          </span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>Running Containers</p>
            <span className="metric-icon">▤</span>
          </div>
          <h2>{runningContainers}</h2>{" "}
          <span className="metric-positive">
            <p>Containers currently running</p>
          </span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>Not Running</p>
            <span className="metric-icon">◷</span>
          </div>
          <h2>{notRunningContainers}</h2>{" "}
          <span className="metric-positive">
            <p>Containers not currently running</p>
          </span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>API Status</p>
            <span className="metric-icon">⇧</span>
          </div>
          <h2>{error ? "Offline" : loading ? "Connecting..." : "Connected"}</h2>{" "}
          <span className="metric-positive">
            <p>{error ? error : "CloudPilot backend connection"}</p>
          </span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>API Memory Usage</p>
            <span className="metric-icon">▥</span>
          </div>

          <h2>
            {apiStats
              ? `${(apiStats.memory_usage_bytes / (1024 * 1024)).toFixed(1)} MB`
              : "Loading..."}
          </h2>

          <span className="metric-positive">
            <p>
              {apiStats
                ? `${apiStats.memory_percent}% of container memory limit`
                : "Fetching memory statistics"}
            </p>
          </span>
        </div>
        <div className="metric-card">
          <div className="metric-top">
            <p>Database Size</p>
            <span className="metric-icon">▤</span>
          </div>
          <h2>
            {storageStats
              ? `${storageStats.database_size_mb.toFixed(2)} MB`
              : "Loading..."}
          </h2>
          <span className="metric-positive">
            <p>CloudPilot SQLite database</p>
          </span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>Application Storage</p>
            <span className="metric-icon">▥</span>
          </div>
          <h2>
            {storageStats
              ? `${storageStats.application_storage_mb.toFixed(2)} MB`
              : "Loading..."}
          </h2>
          <span className="metric-positive">
            <p>Total files stored in /data</p>
          </span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <p>Available Disk Space</p>
            <span className="metric-icon">▦</span>
          </div>
          <h2>
            {storageStats
              ? `${(storageStats.storage_free_bytes / 1024 ** 3).toFixed(1)} GB`
              : "Loading..."}
          </h2>
          <span className="metric-positive">
            <p>
              {storageStats
                ? `${storageStats.storage_used_percent}% filesystem used`
                : "Fetching storage statistics"}
            </p>
          </span>
        </div>
      </section>

      {/* PERFORMANCE AND SYSTEM HEALTH */}
      <section className="dashboard-panels">
        <div className="dashboard-panel performance-panel">
          <div className="panel-heading">
            <div>
              <h3>Live CPU Performance — {currentCpu.toFixed(2)}%</h3>{" "}
              <p>CPU utilization over time</p>
            </div>
            <span className="panel-period">Live · 5-second updates</span>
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
                  points={`${cpuChartPoints} 600,200 0,200`}
                  fill="url(#chartFill)"
                />

                <polyline
                  points={cpuChartPoints}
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
            Live CPU readings from your first running container. Showing the
            latest 12 samples.{" "}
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
            <div className="health-number">
              {runningContainers}/{totalContainers}
            </div>
            <span>Containers running</span>
          </div>

          <div className="health-progress">
            <div
              style={{
                width:
                  totalContainers === 0
                    ? "0%"
                    : `${(runningContainers / totalContainers) * 100}%`,
              }}
            ></div>
          </div>

          <div className="health-item">
            <span className="health-indicator online"></span>
            <span>Running containers</span>
            <strong>{runningContainers}</strong>
          </div>

          <div className="health-item">
            <span className="health-indicator offline"></span>
            <span>Not running</span>
            <strong>{notRunningContainers}</strong>
          </div>

          <div className="health-item">
            <span
              className={`health-indicator ${
                health?.status === "healthy" ? "online" : "offline"
              }`}
            ></span>
            <span>Backend Health</span>
            <strong>{health?.status || "Checking..."}</strong>
          </div>

          {health?.components &&
            Object.entries(health.components).map(([component, status]) => (
              <div className="health-item" key={component}>
                <span
                  className={`health-indicator ${
                    status === "healthy" ? "online" : "offline"
                  }`}
                ></span>

                <span>{component.toUpperCase()}</span>

                <strong>{status}</strong>
              </div>
            ))}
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
