import { useState, useEffect } from "react";
import "./Deployments.css";

function Deployments() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 3;
  const [selectedDeployment, setSelectedDeployment] = useState(null);

  const [deploymentRecords, setDeploymentRecords] = useState(() => {
    const savedDeployments = localStorage.getItem("cloudpilot-deployments");

    if (savedDeployments) {
      return JSON.parse(savedDeployments);
    }

    return [
      {
        id: 1,
        application: "CloudPilot API",
        environment: "Production",
        version: "v1.4.2",
        status: "Success",
        triggeredBy: "Administrator",
        time: "Dec 03, 2026 · 10:42 AM",
      },
      {
        id: 2,
        application: "Frontend Dashboard",
        environment: "Production",
        version: "v1.4.1",
        status: "In Progress",
        triggeredBy: "Administrator",
        time: "Dec 03, 2026 · 11:15 AM",
      },
      {
        id: 3,
        application: "Authentication Service",
        environment: "Staging",
        version: "v1.3.8",
        status: "Failed",
        triggeredBy: "Developer",
        time: "Dec 02, 2026 · 04:30 PM",
      },
      {
        id: 4,
        application: "Monitoring Worker",
        environment: "Development",
        version: "v1.2.5",
        status: "Success",
        triggeredBy: "Administrator",
        time: "Dec 02, 2026 · 02:10 PM",
      },
      {
        id: 5,
        application: "CloudPilot API",
        environment: "Staging",
        version: "v1.4.2",
        status: "Success",
        triggeredBy: "Developer",
        time: "Dec 01, 2026 · 09:20 AM",
      },
    ];
  });

  useEffect(() => {
    localStorage.setItem(
      "cloudpilot-deployments",
      JSON.stringify(deploymentRecords),
    );
  }, [deploymentRecords]);

  const filteredDeployments = deploymentRecords.filter((deployment) => {
    const matchesSearch =
      deployment.application.toLowerCase().includes(searchTerm.toLowerCase()) ||
      deployment.version.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || deployment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });
  const totalPages = Math.ceil(filteredDeployments.length / recordsPerPage);

  const startIndex = (currentPage - 1) * recordsPerPage;

  const currentDeployments = filteredDeployments.slice(
    startIndex,
    startIndex + recordsPerPage,
  );

  const handleRedeploy = () => {
    const confirmed = window.confirm(
      "Are you sure you want to redeploy this application?",
    );

    if (!confirmed || !selectedDeployment) {
      return;
    }
    console.log("Selected deployment:", selectedDeployment);

    const updatedDeployment = {
      ...selectedDeployment,
      status: "In Progress",
      time: new Date().toLocaleString(),
    };

    setDeploymentRecords((previousRecords) =>
      previousRecords.map((deployment) =>
        deployment.id === selectedDeployment.id
          ? updatedDeployment
          : deployment,
      ),
    );

    setSelectedDeployment(updatedDeployment);
    setTimeout(() => {
      const completedDeployment = {
        ...updatedDeployment,
        status: "Success",
      };

      setDeploymentRecords((previousRecords) =>
        previousRecords.map((deployment) =>
          deployment.id === completedDeployment.id
            ? completedDeployment
            : deployment,
        ),
      );

      setSelectedDeployment(completedDeployment);
    }, 5000);
    console.log("Updated deployment:", updatedDeployment);

    alert("Redeployment started successfully! (Demo only)");
  };

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>Deployments</h1>
        <p>Monitor and manage your application deployments.</p>
      </div>

      <section className="metrics-grid">
        <div className="metric-card">
          <p>Total Deployments</p>
          <h2>24</h2>
          <span>Across all environments</span>
        </div>

        <div className="metric-card">
          <p>Successful</p>
          <h2>21</h2>
          <span>Completed successfully</span>
        </div>

        <div className="metric-card">
          <p>Failed</p>
          <h2>2</h2>
          <span>Require attention</span>
        </div>

        <div className="metric-card">
          <p>In Progress</p>
          <h2>1</h2>
          <span>Currently deploying</span>
        </div>
      </section>

      <section className="deployment-history">
        <div className="deployment-history-heading">
          <div>
            <h2>Deployment History</h2>
            <p>Track application releases across your environments.</p>
          </div>

          <span className="deployment-count">
            {deploymentRecords.length} Records
          </span>
        </div>

        <div className="deployment-filters">
          <div className="deployment-search">
            <span>⌕</span>
            <input
              type="search"
              placeholder="Search applications or versions..."
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="All">All statuses</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
            <option value="In Progress">In Progress</option>
          </select>
        </div>

        <div className="deployment-table-wrapper">
          <table className="deployment-table">
            <thead>
              <tr>
                <th>APPLICATION</th>
                <th>ENVIRONMENT</th>
                <th>VERSION</th>
                <th>STATUS</th>
                <th>TRIGGERED BY</th>
                <th>TIME</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {currentDeployments.map((deployment) => (
                <tr key={deployment.id}>
                  <td className="deployment-application">
                    {deployment.application}
                  </td>
                  <td>{deployment.environment}</td>
                  <td>{deployment.version}</td>
                  <td>
                    <span
                      className={`deployment-status ${deployment.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      {deployment.status}
                    </span>
                  </td>
                  <td>{deployment.triggeredBy}</td>
                  <td>{deployment.time}</td>
                  <td>
                    <button
                      className="deployment-view-button"
                      onClick={() => setSelectedDeployment(deployment)}
                    >
                      View
                    </button>{" "}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selectedDeployment && (
          <div className="deployment-details">
            <div className="deployment-details-header">
              <h2>Deployment Details</h2>

              <button
                style={{ marginLeft: "auto" }}
                onClick={() => setSelectedDeployment(null)}
              >
                Close
              </button>
            </div>
            <button className="redeploy-button" onClick={handleRedeploy}>
              Redeploy
            </button>
            <div className="deployment-progress">
              <div className="deployment-progress-header">
                <strong>Deployment Progress</strong>
                <span>
                  {selectedDeployment.status === "Success"
                    ? "100%"
                    : "In Progress"}
                </span>
              </div>

              <div className="deployment-progress-track">
                <div
                  className={`deployment-progress-fill ${
                    selectedDeployment.status === "Success"
                      ? "completed"
                      : "running"
                  }`}
                ></div>
              </div>
            </div>
            <div className="deployment-details-content">
              <p>
                <strong>Application:</strong> {selectedDeployment.application}
              </p>

              <p>
                <strong>Environment:</strong> {selectedDeployment.environment}
              </p>

              <p>
                <strong>Version:</strong> {selectedDeployment.version}
              </p>

              <p>
                <strong>Status:</strong> {selectedDeployment.status}
              </p>

              <p>
                <strong>Triggered By:</strong> {selectedDeployment.triggeredBy}
              </p>

              <p>
                <strong>Deployment Time:</strong> {selectedDeployment.time}
              </p>
            </div>
          </div>
        )}
        <div className="pagination">
          <button
            onClick={() => setCurrentPage((page) => page - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>

          <span>
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage((page) => page + 1)}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}

export default Deployments;
