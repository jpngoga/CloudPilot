import { apiFetch } from "../lib/api";
import { useState, useEffect } from "react";
import "./Deployments.css";

function Deployments() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 3;
  const [selectedDeployment, setSelectedDeployment] = useState(null);

  const [deploymentRecords, setDeploymentRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [redeploying, setRedeploying] = useState(false);
  const [redeployMessage, setRedeployMessage] = useState("");

  const [newDeployment, setNewDeployment] = useState({
    project_name: "",
    image: "",
    container_name: "",
  });

  const [creatingDeployment, setCreatingDeployment] = useState(false);
  const [createMessage, setCreateMessage] = useState("");

  useEffect(() => {
    const fetchDeployments = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await apiFetch("http://localhost:8000/deployments");

        if (!response.ok) {
          throw new Error("Failed to fetch deployments");
        }

        const data = await response.json();

        const formattedDeployments = data.map((deployment) => ({
          id: deployment.id,
          application: deployment.project_name,
          environment: "Docker",
          version: deployment.image,
          status: deployment.status,
          triggeredBy: "API",
          time: deployment.created_at
            ? new Date(deployment.created_at).toLocaleString()
            : "—",
        }));

        setDeploymentRecords(formattedDeployments);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDeployments();
  }, []);

  const handleRedeploy = async () => {
    if (!selectedDeployment || redeploying) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to redeploy ${selectedDeployment.application}?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setRedeploying(true);
      setRedeployMessage("");

      const response = await apiFetch(
        `http://localhost:8000/deployments/${selectedDeployment.id}/redeploy`,
        {
          method: "POST",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Redeployment failed");
      }

      setRedeployMessage("Redeployment successful!");

      window.dispatchEvent(
        new CustomEvent("cloudpilot-notification", {
          detail: {
            title: "Redeployment successful",
            message: `${selectedDeployment.application} was successfully redeployed.`,
            type: "success",
          },
        }),
      );

      setDeploymentRecords((previousRecords) =>
        previousRecords.map((deployment) =>
          deployment.id === selectedDeployment.id
            ? {
                ...deployment,
                status: data.status,
                time: new Date().toLocaleString(),
              }
            : deployment,
        ),
      );

      setSelectedDeployment((previous) => ({
        ...previous,
        status: data.status,
        time: new Date().toLocaleString(),
      }));
    } catch (error) {
      setRedeployMessage(error.message);

      window.dispatchEvent(
        new CustomEvent("cloudpilot-notification", {
          detail: {
            title: "Redeployment failed",
            message: `${selectedDeployment.application}: ${error.message}`,
            type: "error",
          },
        }),
      );
    } finally {
      setRedeploying(false);
    }
  };

  const handleCreateDeployment = async (event) => {
    event.preventDefault();

    if (creatingDeployment) return;

    try {
      setCreatingDeployment(true);
      setCreateMessage("");

      const response = await apiFetch("http://localhost:8000/deployments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newDeployment),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Deployment creation failed");
      }

      setCreateMessage("Deployment created successfully!");

      window.dispatchEvent(
        new CustomEvent("cloudpilot-notification", {
          detail: {
            title: "Deployment created",
            message: `${newDeployment.project_name} was successfully deployed.`,
            type: "success",
          },
        }),
      );

      setNewDeployment({
        project_name: "",
        image: "",
        container_name: "",
      });

      const historyResponse = await apiFetch("http://localhost:8000/deployments");

      if (!historyResponse.ok) {
        throw new Error("Deployment created, but history refresh failed");
      }

      const historyData = await historyResponse.json();

      setDeploymentRecords(
        historyData.map((deployment) => ({
          id: deployment.id,
          application: deployment.project_name,
          environment: "Docker",
          version: deployment.image,
          status: deployment.status,
          triggeredBy: "API",
          time: deployment.created_at
            ? new Date(deployment.created_at).toLocaleString()
            : "—",
        })),
      );
    } catch (error) {
      setCreateMessage(error.message);

      window.dispatchEvent(
        new CustomEvent("cloudpilot-notification", {
          detail: {
            title: "Deployment failed",
            message: `${newDeployment.project_name || "New deployment"}: ${error.message}`,
            type: "error",
          },
        }),
      );
    } finally {
      setCreatingDeployment(false);
    }
  };

  const filteredDeployments = deploymentRecords.filter((deployment) => {
    const matchesSearch =
      deployment.application.toLowerCase().includes(searchTerm.toLowerCase()) ||
      deployment.version.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || deployment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDeployments.length / recordsPerPage),
  );
  const startIndex = (currentPage - 1) * recordsPerPage;

  const currentDeployments = filteredDeployments.slice(
    startIndex,
    startIndex + recordsPerPage,
  );

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>Deployments</h1>
        <p>Monitor and manage your application deployments.</p>
      </div>

      <div className="metric-card">
        <p>Total Deployments</p>
        <h2>{deploymentRecords.length}</h2>
        <span>Across all environments</span>
      </div>

      <div className="metric-card">
        <p>Running</p>
        <h2>
          {deploymentRecords.filter((item) => item.status === "running").length}
        </h2>
        <span>Currently running</span>
      </div>

      <div className="metric-card">
        <p>Failed</p>
        <h2>
          {deploymentRecords.filter((item) => item.status === "failed").length}
        </h2>
        <span>Require attention</span>
      </div>

      <div className="metric-card">
        <p>Pending</p>
        <h2>
          {deploymentRecords.filter((item) => item.status === "pending").length}
        </h2>
        <span>Awaiting deployment</span>
      </div>

      <section className="deployment-create">
        <div className="deployment-create-heading">
          <h2>Create New Deployment</h2>
          <p>Deploy a Docker image as a managed container.</p>
        </div>

        <form onSubmit={handleCreateDeployment}>
          <div className="deployment-form-grid">
            <div className="deployment-form-field">
              <label htmlFor="project_name">Project Name</label>
              <input
                id="project_name"
                type="text"
                value={newDeployment.project_name}
                onChange={(event) =>
                  setNewDeployment({
                    ...newDeployment,
                    project_name: event.target.value,
                  })
                }
                placeholder="e.g. My Web Application"
                minLength={2}
                maxLength={100}
                required
              />
            </div>

            <div className="deployment-form-field">
              <label htmlFor="docker_image">Docker Image</label>
              <input
                id="docker_image"
                type="text"
                value={newDeployment.image}
                onChange={(event) =>
                  setNewDeployment({
                    ...newDeployment,
                    image: event.target.value,
                  })
                }
                placeholder="e.g. nginx:alpine"
                maxLength={255}
                required
              />
            </div>

            <div className="deployment-form-field">
              <label htmlFor="container_name">Container Name</label>
              <input
                id="container_name"
                type="text"
                value={newDeployment.container_name}
                onChange={(event) =>
                  setNewDeployment({
                    ...newDeployment,
                    container_name: event.target.value,
                  })
                }
                placeholder="e.g. my-web-app"
                minLength={2}
                maxLength={100}
                required
              />
            </div>
          </div>

          <div className="deployment-form-actions">
            <button type="submit" disabled={creatingDeployment}>
              {creatingDeployment ? "Deploying..." : "Create Deployment"}
            </button>

            {createMessage && <p role="status">{createMessage}</p>}
          </div>
        </form>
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
            <option value="running">Running</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {loading && (
          <p className="deployment-message">Loading deployments...</p>
        )}

        {error && (
          <p className="deployment-message deployment-error">{error}</p>
        )}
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
              {currentDeployments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="deployment-empty">
                    No deployments found.
                  </td>
                </tr>
              ) : (
                currentDeployments.map((deployment) => (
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
                      </button>
                    </td>
                  </tr>
                ))
              )}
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

            {redeployMessage && (
              <p className="deployment-message">{redeployMessage}</p>
            )}

            <button
              className="redeploy-button"
              onClick={handleRedeploy}
              disabled={redeploying}
            >
              {redeploying ? "Redeploying..." : "Redeploy"}
            </button>

            <div className="deployment-progress">
              <div className="deployment-progress-header">
                <strong>Deployment Progress</strong>
                <span>
                  {selectedDeployment.status === "running"
                    ? "100%"
                    : selectedDeployment.status === "failed"
                      ? "Failed"
                      : "Pending"}
                </span>
              </div>

              <div className="deployment-progress-track">
                <div
                  className={`deployment-progress-fill ${
                    selectedDeployment.status === "running"
                      ? "completed"
                      : selectedDeployment.status === "failed"
                        ? "failed"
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
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage <= 1}
          >
            Previous
          </button>

          <span>
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() =>
              setCurrentPage((page) => Math.min(totalPages, page + 1))
            }
            disabled={currentPage >= totalPages}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}

export default Deployments;
