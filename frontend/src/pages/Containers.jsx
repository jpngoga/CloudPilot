import { useState, useEffect } from "react";
import "./Containers.css";

const initialContainers = [
  {
    id: 1,
    name: "cloudpilot-api",
    image: "node:22-alpine",
    environment: "Production",
    status: "Running",
  },
  {
    id: 2,
    name: "frontend-dashboard",
    image: "nginx:alpine",
    environment: "Production",
    status: "Running",
  },
  {
    id: 3,
    name: "authentication-service",
    image: "python:3.12",
    environment: "Staging",
    status: "Running",
  },
  {
    id: 4,
    name: "monitoring-worker",
    image: "python:3.12",
    environment: "Development",
    status: "Stopped",
  },
  {
    id: 5,
    name: "redis-cache",
    image: "redis:7",
    environment: "Production",
    status: "Stopped",
  },
  {
    id: 6,
    name: "database-service",
    image: "postgres:16",
    environment: "Staging",
    status: "Unhealthy",
  },
];

function Containers() {
  const [containers, setContainers] = useState(() => {
    const savedContainers = localStorage.getItem("cloudpilot-containers");

    if (savedContainers) {
      return JSON.parse(savedContainers);
    }

    return initialContainers;
  });
  useEffect(() => {
    localStorage.setItem("cloudpilot-containers", JSON.stringify(containers));
  }, [containers]);

  const [searchTerm, setSearchTerm] = useState("");
  const [environmentFilter, setEnvironmentFilter] = useState("All");

  const totalContainers = containers.length;

  const runningContainers = containers.filter(
    (container) => container.status === "Running",
  );

  const stoppedContainers = containers.filter(
    (container) => container.status === "Stopped",
  );

  const unhealthyContainers = containers.filter(
    (container) => container.status === "Unhealthy",
  );

  const filteredContainers = containers.filter((container) => {
    const matchesSearch =
      container.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      container.image.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesEnvironment =
      environmentFilter === "All" ||
      container.environment === environmentFilter;

    return matchesSearch && matchesEnvironment;
  });

  const handleContainerAction = (id) => {
    setContainers((previousContainers) =>
      previousContainers.map((container) => {
        if (container.id !== id) {
          return container;
        }

        return {
          ...container,
          status: container.status === "Running" ? "Stopped" : "Running",
        };
      }),
    );
  };

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>Containers</h1>
        <p>Monitor and manage your running containers.</p>
      </div>

      {/* CONTAINER METRICS */}

      <section className="metrics-grid">
        <div className="metric-card">
          <p>Total Containers</p>
          <h2>{totalContainers}</h2>
          <span>Across all environments</span>
        </div>

        <div className="metric-card">
          <p>Running</p>
          <h2>{runningContainers.length}</h2>
          <span>Currently active</span>
        </div>

        <div className="metric-card">
          <p>Stopped</p>
          <h2>{stoppedContainers.length}</h2>
          <span>Not currently running</span>
        </div>

        <div className="metric-card">
          <p>Unhealthy</p>
          <h2>{unhealthyContainers.length}</h2>
          <span>Needs attention</span>
        </div>
      </section>

      {/* CONTAINER INVENTORY */}

      <section className="container-inventory">
        <div className="container-section-heading">
          <div>
            <h2>Container Inventory</h2>
            <p>View and manage your containers.</p>
          </div>
        </div>

        {/* SEARCH AND FILTER */}

        <div className="container-filters">
          <input
            type="text"
            placeholder="Search containers or images..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          <select
            value={environmentFilter}
            onChange={(event) => setEnvironmentFilter(event.target.value)}
          >
            <option value="All">All Environments</option>
            <option value="Production">Production</option>
            <option value="Staging">Staging</option>
            <option value="Development">Development</option>
          </select>
        </div>

        {/* CONTAINER TABLE */}

        <div className="container-table-wrapper">
          <table className="container-table">
            <thead>
              <tr>
                <th>Container</th>
                <th>Docker Image</th>
                <th>Environment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredContainers.length > 0 ? (
                filteredContainers.map((container) => (
                  <tr key={container.id}>
                    <td>
                      <strong>{container.name}</strong>
                    </td>

                    <td>{container.image}</td>

                    <td>{container.environment}</td>

                    <td>
                      <span
                        className={`container-status ${container.status.toLowerCase()}`}
                      >
                        <span className="container-status-dot"></span>
                        {container.status}
                      </span>
                    </td>

                    <td>
                      <button
                        className={`container-action-button ${
                          container.status === "Running"
                            ? "stop-action"
                            : "start-action"
                        }`}
                        onClick={() => handleContainerAction(container.id)}
                      >
                        {container.status === "Running"
                          ? "Stop"
                          : container.status === "Unhealthy"
                            ? "Restart"
                            : "Start"}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="container-empty">
                    No containers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Containers;
