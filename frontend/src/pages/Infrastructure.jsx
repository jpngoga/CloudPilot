import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./Infrastructure.css";
const servers = [
  {
    id: 1,
    name: "CloudPilot API Server",
    environment: "Production",
    ip: "192.168.1.10",
    cpu: 46,
    memory: 58,
    status: "Online",
  },
  {
    id: 2,
    name: "Frontend Server",
    environment: "Production",
    ip: "192.168.1.11",
    cpu: 65,
    memory: 54,
    status: "Online",
  },
  {
    id: 3,
    name: "Authentication Server",
    environment: "Staging",
    ip: "192.168.1.12",
    cpu: 51,
    memory: 72,
    status: "Online",
  },
  {
    id: 4,
    name: "Monitoring Server",
    environment: "Development",
    ip: "192.168.1.13",
    cpu: 60,
    memory: 40,
    status: "Online",
  },
];
function Infrastructure() {
  const navigate = useNavigate();
  const { serverId } = useParams();

  const [environmentFilter, setEnvironmentFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const selectedServer = serverId
    ? servers.find((server) => server.id === Number(serverId))
    : null;

  // SERVER HEALTH CALCULATIONS

  const totalServers = servers.length;

  const onlineServers = servers.filter((server) => server.status === "Online");

  const averageCpu = (
    servers.reduce((total, server) => total + server.cpu, 0) / totalServers
  ).toFixed(1);

  const averageMemory = (
    servers.reduce((total, server) => total + server.memory, 0) / totalServers
  ).toFixed(1);

  const availability = Math.round((onlineServers.length / totalServers) * 100);

  // DETERMINE RESOURCE HEALTH

  const getHealthStatus = (value) => {
    if (value >= 80) {
      return "critical";
    }

    if (value >= 60) {
      return "warning";
    }

    return "healthy";
  };

  const filteredServers = servers.filter((server) => {
    const matchesEnvironment =
      environmentFilter === "All" || server.environment === environmentFilter;

    const matchesSearch =
      server.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.ip.includes(searchTerm);

    return matchesEnvironment && matchesSearch;
  });
  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>Infrastructure</h1>
        <p>Monitor the health and performance of your infrastructure.</p>
      </div>

      <section className="metrics-grid">
        <div className="metric-card">
          <p>Total Servers</p>
          <h2>{totalServers}</h2>
          <span>Registered servers</span>
        </div>

        <div className="metric-card">
          <p>Online Servers</p>
          <h2>{onlineServers.length}</h2>
          <span>Currently operational</span>
        </div>

        <div className="metric-card">
          <p>Offline Servers</p>
          <h2>
            {servers.filter((server) => server.status === "Offline").length}
          </h2>
          <span>Require attention</span>
        </div>

        <div className="metric-card">
          <p>Environments</p>
          <h2>{new Set(servers.map((server) => server.environment)).size}</h2>
          <span>Development, staging, production</span>
        </div>
      </section>
      <section className="server-health-overview">
        <div className="health-card">
          <h3>CPU Health</h3>
          <div className="health-value">
            <span
              className={`health-indicator ${getHealthStatus(Number(averageCpu))}`}
            ></span>
            {averageCpu}%
          </div>{" "}
          <span className="health-description">Average CPU utilization</span>
        </div>

        <div className="health-card">
          <h3>Memory Health</h3>
          <div className="health-value">
            <span
              className={`health-indicator ${getHealthStatus(Number(averageMemory))}`}
            ></span>
            {averageMemory}%
          </div>{" "}
          <span className="health-description">Average memory utilization</span>
        </div>

        <div className="health-card">
          <h3>Server Availability</h3>
          <div className="health-value">
            <span className="health-indicator"></span>
            {availability}%{" "}
          </div>
          <span className="health-description">
            {onlineServers.length} out of {totalServers} servers online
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
            <h2>Server Details</h2>
            <p>{selectedServer.name}</p>
          </div>

          <div className="server-details-grid">
            <div>
              <span>Environment</span>
              <strong>{selectedServer.environment}</strong>
            </div>
            <div>
              <span>IP Address</span>
              <strong>{selectedServer.ip}</strong>
            </div>
            <div>
              <span>CPU Usage</span>
              <strong>{selectedServer.cpu}%</strong>
            </div>
            <div>
              <span>Memory Usage</span>
              <strong>{selectedServer.memory}%</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{selectedServer.status}</strong>
            </div>
          </div>
        </section>
      ) : (
        <section className="server-inventory">
          <div className="section-heading">
            <h2>Server Inventory</h2>
            <p>Monitor and manage your registered servers.</p>
          </div>

          <div className="server-filters">
            <input
              type="text"
              placeholder="Search server name or IP..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="server-search"
            />

            <label htmlFor="environment-filter">Filter by environment:</label>

            <select
              id="environment-filter"
              value={environmentFilter}
              onChange={(event) => setEnvironmentFilter(event.target.value)}
            >
              <option value="All">All Environments</option>
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Development">Development</option>
            </select>
          </div>

          <div className="server-table-container">
            <table className="server-table">
              <thead>
                <tr>
                  <th>SERVER NAME</th>
                  <th>ENVIRONMENT</th>
                  <th>IP ADDRESS</th>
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
                    <td>{server.environment}</td>
                    <td>{server.ip}</td>

                    <td>
                      <div className="resource-cell">
                        <div className="resource-track">
                          <div
                            className={`resource-fill ${
                              server.cpu < 50 ? "cpu-low" : "cpu-high"
                            }`}
                            style={{ width: `${server.cpu}%` }}
                          ></div>
                        </div>
                        <span>{server.cpu}%</span>
                      </div>
                    </td>

                    <td>
                      <div className="resource-cell">
                        <div className="resource-track">
                          <div
                            className={`resource-fill ${
                              server.memory < 50 ? "memory-low" : "memory-high"
                            }`}
                            style={{ width: `${server.memory}%` }}
                          ></div>
                        </div>
                        <span>{server.memory}%</span>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`server-status ${server.status.toLowerCase()}`}
                      >
                        {server.status}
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
