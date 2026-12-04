import { useState, useEffect } from "react";
import "./Containers.css";

function Containers() {
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchContainers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("http://localhost:8000/containers");

      if (!response.ok) {
        throw new Error("Failed to fetch containers");
      }

      const data = await response.json();

      const formattedContainers = data.map((container) => ({
        ...container,
        status:
          container.status === "running"
            ? "Running"
            : container.status === "paused"
              ? "Paused"
              : container.status === "restarting"
                ? "Restarting"
                : "Stopped",
      }));

      setContainers(formattedContainers);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContainers();
  }, []);
  const handleContainerAction = (containerId, action) => {
    const container = containers.find((item) => item.id === containerId);

    setPendingAction({
      containerId,
      action,
      containerName: container?.name || "this container",
    });
  };

  const confirmContainerAction = async () => {
    if (!pendingAction) return;

    const { containerId, action } = pendingAction;

    try {
      setActionLoading(true);
      setError("");

      const response = await fetch(
        `http://localhost:8000/containers/${containerId}/${action}`,
        {
          method: "POST",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || `Failed to ${action} container`);
      }

      setPendingAction(null);
      await fetchContainers();
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading(false);
    }
  };
  const [searchTerm, setSearchTerm] = useState("");
  const filteredContainers = containers.filter((container) => {
    return (
      container.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      container.image.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const totalContainers = containers.length;

  const runningContainers = containers.filter(
    (container) => container.status === "Running",
  );

  const stoppedContainers = containers.filter(
    (container) => container.status === "Stopped",
  );

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>Containers</h1>
        <p>Monitor and manage your running containers.</p>
      </div>

      {/* CONTAINER METRICS */}

      <section className="metrics-grid">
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
      </section>

      {/* CONTAINER INVENTORY */}

      <section className="container-inventory">
        <div className="container-section-heading">
          {loading && <p>Loading Docker containers...</p>}

          {error && <p className="container-error">{error}</p>}
          <div>
            <h2>Container Inventory</h2>
            <p>View and manage your containers.</p>
          </div>
        </div>

        {/* SEARCH AND FILTER */}

        {/* CONTAINER TABLE */}

        <div className="container-table-wrapper">
          <table className="container-table">
            <thead>
              <tr>
                <th>Container</th>
                <th>Docker Image</th>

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

                    <td>
                      <span
                        className={`container-status ${container.status.toLowerCase()}`}
                      >
                        <span className="container-status-dot"></span>
                        {container.status}
                      </span>
                    </td>

                    <td>
                      {container.status === "Running" ? (
                        <>
                          <button
                            className="container-action-button stop-action"
                            onClick={() =>
                              handleContainerAction(container.id, "stop")
                            }
                          >
                            Stop
                          </button>

                          <button
                            className="container-action-button restart-action"
                            onClick={() =>
                              handleContainerAction(container.id, "restart")
                            }
                          >
                            Restart
                          </button>
                        </>
                      ) : (
                        <button
                          className="container-action-button start-action"
                          onClick={() =>
                            handleContainerAction(container.id, "start")
                          }
                        >
                          Start
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="container-empty">
                    No containers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {pendingAction && (
        <div className="container-modal-overlay">
          <div
            className="container-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="container-modal-title"
          >
            <h2 id="container-modal-title">
              {pendingAction.action === "stop"
                ? "Stop container?"
                : pendingAction.action === "restart"
                  ? "Restart container?"
                  : "Start container?"}
            </h2>

            <p>
              Are you sure you want to {pendingAction.action}{" "}
              <strong>{pendingAction.containerName}</strong>?
            </p>

            <div className="container-modal-actions">
              <button
                type="button"
                className="modal-cancel-button"
                disabled={actionLoading}
                onClick={() => setPendingAction(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="modal-confirm-button"
                disabled={actionLoading}
                onClick={confirmContainerAction}
              >
                {actionLoading
                  ? "Processing..."
                  : `Confirm ${pendingAction.action}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Containers;
