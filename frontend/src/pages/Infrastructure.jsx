import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { useNavigate, useParams } from "react-router-dom";
import "./Infrastructure.css";

function Infrastructure() {
  const navigate = useNavigate();
  const { serverId } = useParams();

  const [servers, setServers] = useState([
    {
      id: 1,
      name: "CloudPilot API",
      type: "Backend Service",
      status: "Checking",
    },
    {
      id: 2,
      name: "Frontend",
      type: "Web Application",
      status: "Checking",
    },
    {
      id: 3,
      name: "Docker Engine",
      type: "Container Runtime",
      status: "Checking",
    },
    {
      id: 4,
      name: "SQLite Database",
      type: "Database",
      status: "Checking",
    },
  ]);

  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState("");
  const [apiMetrics, setApiMetrics] = useState(null);
  const [frontendMetrics, setFrontendMetrics] = useState(null);
  const [dockerMetrics, setDockerMetrics] = useState(null);
  const [databaseMetrics, setDatabaseMetrics] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const checkInfrastructure = async () => {
      try {
        setHealthLoading(true);
        setHealthError("");

        const response = await fetch("http://localhost:8000/health");
        const frontendResponse = await fetch(window.location.origin);
        const frontendStatus = frontendResponse.ok ? "healthy" : "unhealthy";

        if (!response.ok) {
          throw new Error("Unable to retrieve infrastructure health");
        }

        const data = await response.json();
        try {
          const metricsResponse = await fetch(
            "http://localhost:8000/infrastructure/api/stats",
          );

          if (!metricsResponse.ok) {
            throw new Error("Unable to retrieve API metrics");
          }

          const metricsData = await metricsResponse.json();
          setApiMetrics(metricsData);
        } catch {
          setApiMetrics(null);
        }

        try {
          const frontendMetricsResponse = await fetch(
            "http://localhost:8000/infrastructure/frontend/stats",
          );

          if (!frontendMetricsResponse.ok) {
            throw new Error("Unable to retrieve frontend metrics");
          }

          const frontendMetricsData = await frontendMetricsResponse.json();
          setFrontendMetrics(frontendMetricsData);
        } catch {
          setFrontendMetrics(null);
        }

        try {
          const dockerMetricsResponse = await fetch(
            "http://localhost:8000/infrastructure/docker/stats",
          );

          if (!dockerMetricsResponse.ok) {
            throw new Error("Unable to retrieve Docker metrics");
          }

          const dockerMetricsData = await dockerMetricsResponse.json();
          setDockerMetrics(dockerMetricsData);
        } catch {
          setDockerMetrics(null);
        }

        try {
          const databaseMetricsResponse = await fetch(
            "http://localhost:8000/infrastructure/database/stats",
          );

          if (!databaseMetricsResponse.ok) {
            throw new Error("Unable to retrieve database metrics");
          }

          const databaseMetricsData = await databaseMetricsResponse.json();
          setDatabaseMetrics(databaseMetricsData);
        } catch {
          setDatabaseMetrics(null);
        }
        const components = data.components;

        setServers((previousServers) =>
          previousServers.map((server) => {
            let componentStatus;

            if (server.id === 1) {
              componentStatus = components.api;
            } else if (server.id === 2) {
              componentStatus = frontendStatus;
            } else if (server.id === 3) {
              componentStatus = components.docker;
            } else if (server.id === 4) {
              componentStatus = components.database;
            }

            return {
              ...server,
              status: componentStatus === "healthy" ? "Online" : "Offline",
            };
          }),
        );
      } catch (error) {
        setHealthError(error.message);
      } finally {
        setHealthLoading(false);
      }
    };

    checkInfrastructure();
  }, []);

  useEffect(() => {
    const collectAndLoadHistory = async () => {
      try {
        await fetch("http://localhost:8000/infrastructure/metrics/collect", {
          method: "POST",
        });

        const response = await fetch(
          "http://localhost:8000/infrastructure/metrics/history?limit=150",
        );

        if (!response.ok) {
          throw new Error("Unable to load monitoring history");
        }

        const data = await response.json();
        setHistory(data);
      } catch (error) {
        console.error("Monitoring history error:", error);
      }
    };

    collectAndLoadHistory();

    const interval = setInterval(collectAndLoadHistory, 30000);

    return () => clearInterval(interval);
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const selectedServer = serverId
    ? servers.find((server) => server.id === Number(serverId))
    : null;

  // INFRASTRUCTURE HEALTH CALCULATIONS

  const totalServers = servers.length;

  const onlineServers = servers.filter((server) => server.status === "Online");

  const offlineServers = servers.filter(
    (server) => server.status === "Offline",
  );

  const availability = totalServers
    ? Math.round((onlineServers.length / totalServers) * 100)
    : 0;

  const filteredServers = servers.filter((server) => {
    const matchesSearch =
      server.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.type.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || server.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const chartData = Object.values(
    history.reduce((groups, metric) => {
      const time = new Date(metric.recorded_at).toLocaleTimeString();

      if (!groups[time]) {
        groups[time] = { time };
      }

      if (metric.component === "CloudPilot API") {
        groups[time].apiCpu = metric.cpu_percent;
        groups[time].apiMemory = metric.memory_percent;
      }

      if (metric.component === "Frontend") {
        groups[time].frontendCpu = metric.cpu_percent;
        groups[time].frontendMemory = metric.memory_percent;
      }

      if (metric.component === "Docker") {
        groups[time].dockerCpu = metric.cpu_percent;
        groups[time].dockerMemory = metric.memory_percent;
      }

      return groups;
    }, {}),
  );

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>Infrastructure</h1>
        <p>
          Monitor the health and availability of your CloudPilot services.
        </p>{" "}
      </div>

      <section className="metrics-grid">
        <div className="metric-card">
          <p>Total Components</p>
          <h2>{totalServers}</h2>
          <span>Registered infrastructure components</span>
        </div>

        <div className="metric-card">
          <p>Operational</p>
          <h2>{onlineServers.length}</h2>
          <span>Currently healthy</span>
        </div>

        <div className="metric-card">
          <p>Offline</p>
          <h2>{offlineServers.length}</h2>
          <span>Require attention</span>
        </div>

        <div className="metric-card">
          <p>Availability</p>
          <h2>{healthLoading ? "—" : `${availability}%`}</h2>
          <span>Component availability</span>
        </div>
      </section>
      <section className="monitoring-history">
        <div className="section-heading">
          <h2>Historical Resource Monitoring</h2>
          <p>CPU and memory usage over time</p>
        </div>

        <div className="history-chart-grid">
          <div className="history-chart-card">
            <h3>CPU Usage (%)</h3>

            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="apiCpu"
                  name="CloudPilot API"
                  stroke="#01346b"
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="frontendCpu"
                  name="Frontend"
                  stroke="#83add7"
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="dockerCpu"
                  name="Docker"
                  stroke="#16a085"
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="history-chart-card">
            <h3>Memory Usage (%)</h3>

            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="apiMemory"
                  name="CloudPilot API"
                  stroke="#01346b"
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="frontendMemory"
                  name="Frontend"
                  stroke="#83add7"
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="dockerMemory"
                  name="Docker"
                  stroke="#16a085"
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="server-health-overview">
        <div className="health-card">
          <h3>API Health</h3>
          <div className="health-value">
            <span
              className={`health-indicator ${onlineServers.some((server) => server.id === 1) ? "healthy" : "critical"}`}
            ></span>
            {healthLoading ? "Checking..." : servers[0].status}
          </div>
          <span className="health-description">
            FastAPI backend availability
          </span>
        </div>

        <div className="health-card">
          <h3>Docker Health</h3>
          <div className="health-value">
            <span
              className={`health-indicator ${onlineServers.some((server) => server.id === 3) ? "healthy" : "critical"}`}
            ></span>
            {healthLoading ? "Checking..." : servers[2].status}
          </div>
          <span className="health-description">Docker Engine connectivity</span>
        </div>

        <div className="health-card">
          <h3>Database Health</h3>
          <div className="health-value">
            <span
              className={`health-indicator ${onlineServers.some((server) => server.id === 4) ? "healthy" : "critical"}`}
            ></span>
            {healthLoading ? "Checking..." : servers[3].status}
          </div>
          <span className="health-description">
            SQLite database connectivity
          </span>
        </div>
      </section>
      {selectedServer ? (
        <section className="server-details">
          <button
            className="server-back-button"
            onClick={() => navigate("/infrastructure")}
          >
            ← Back to Server Inventory
          </button>

          <div className="section-heading">
            <h2>Component Details</h2>
            <p>{selectedServer.name}</p>
          </div>

          <div className="server-details-grid">
            <div>
              <span>Component Type</span>
              <strong>{selectedServer.type}</strong>
            </div>

            <div>
              <span>Component ID</span>
              <strong>{selectedServer.id}</strong>
            </div>

            <div>
              <span>Monitoring</span>
              <strong>Live Health Check</strong>
            </div>

            <div>
              <span>CPU Usage</span>
              <strong>
                {selectedServer.id === 1 && apiMetrics
                  ? `${apiMetrics.cpu_percent}%`
                  : selectedServer.id === 2 && frontendMetrics
                    ? `${frontendMetrics.cpu_percent}%`
                    : selectedServer.id === 3 && dockerMetrics
                      ? `${dockerMetrics.cpu_percent}%`
                      : selectedServer.id === 4 && databaseMetrics
                        ? "N/A"
                        : "Not available"}
              </strong>
            </div>

            <div>
              <span>Memory Usage</span>
              <strong>
                {selectedServer.id === 1 && apiMetrics
                  ? `${(apiMetrics.memory_usage_bytes / (1024 * 1024)).toFixed(2)} MiB`
                  : selectedServer.id === 2 && frontendMetrics
                    ? `${(frontendMetrics.memory_usage_bytes / (1024 * 1024)).toFixed(2)} MiB`
                    : selectedServer.id === 3 && dockerMetrics
                      ? `${(dockerMetrics.memory_usage_bytes / (1024 * 1024)).toFixed(2)} MiB`
                      : selectedServer.id === 4 && databaseMetrics
                        ? `${databaseMetrics.database_size_mb} MiB`
                        : "Not available"}
              </strong>
            </div>

            <div>
              <span>Status</span>
              <strong>
                {healthLoading ? "Checking..." : selectedServer.status}
              </strong>
            </div>
          </div>
        </section>
      ) : (
        <section className="server-inventory">
          <div className="section-heading">
            <h2>Component Inventory</h2>
            <p>
              Monitor the health of your CloudPilot infrastructure components.
            </p>
          </div>

          <div className="server-filters">
            <input
              type="text"
              placeholder="Search component name or type..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="server-search"
            />

            <label htmlFor="status-filter">Filter by status:</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
              <option value="Checking">Checking</option>
            </select>
          </div>

          <div className="server-table-container">
            <table className="server-table">
              <thead>
                <tr>
                  <th>COMPONENT NAME</th>
                  <th>COMPONENT TYPE</th>
                  <th>IDENTIFIER</th>
                  <th>CPU USAGE</th>
                  <th>MEMORY USAGE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {filteredServers.map((server) => (
                  <tr key={server.id}>
                    <td>{server.name}</td>
                    <td>{server.type}</td>
                    <td>Component #{server.id}</td>
                    <td>
                      {server.id === 1 && apiMetrics
                        ? `${apiMetrics.cpu_percent}%`
                        : server.id === 2 && frontendMetrics
                          ? `${frontendMetrics.cpu_percent}%`
                          : server.id === 3 && dockerMetrics
                            ? `${dockerMetrics.cpu_percent}%`
                            : server.id === 4
                              ? "N/A"
                              : "—"}
                    </td>
                    <td>
                      {server.id === 1 && apiMetrics
                        ? `${apiMetrics.memory_percent}%`
                        : server.id === 2 && frontendMetrics
                          ? `${frontendMetrics.memory_percent}%`
                          : server.id === 3 && dockerMetrics
                            ? `${dockerMetrics.memory_percent}%`
                            : server.id === 4 && databaseMetrics
                              ? `${databaseMetrics.database_size_mb} MiB`
                              : "—"}
                    </td>
                    <td>
                      <span
                        className={`server-status ${server.status.toLowerCase()}`}
                      >
                        {healthLoading ? "Checking..." : server.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="server-view-button"
                        onClick={() => navigate(`/infrastructure/${server.id}`)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default Infrastructure;
