import { apiFetch } from "../lib/api";
import { useState, useEffect } from "react";
import "./Logs.css";
function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch("http://localhost:8000/logs");

      if (!response.ok) {
        throw new Error("Failed to fetch system logs");
      }

      const data = await response.json();
      setLogs(data.logs);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchLogs();
  }, []);

  const totalEvents = logs.length;

  const informationCount = logs.filter((log) => log.level === "INFO").length;

  const warningCount = logs.filter((log) => log.level === "WARNING").length;

  const errorCount = logs.filter((log) => log.level === "ERROR").length;

  const filteredLogs =
    levelFilter === "ALL"
      ? logs
      : logs.filter((log) => log.level === levelFilter);

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <h1>System Logs</h1>
        <p>View and monitor activity across your infrastructure.</p>
      </div>

      {loading && <p>Loading system logs...</p>}
      {error && <p className="error-message">{error}</p>}

      <section className="metrics-grid">
        <div className="metric-card">
          <p>Total Events</p>
          <h2>{totalEvents.toLocaleString()}</h2>
          <span>Recorded events</span>
        </div>

        <div className="metric-card">
          <p>Information</p>
          <h2>{informationCount.toLocaleString()}</h2>
          <span>Normal system activity</span>
        </div>

        <div className="metric-card">
          <p>Warnings</p>
          <h2>{warningCount.toLocaleString()}</h2>
          <span>Events to review</span>
        </div>

        <div className="metric-card">
          <p>Errors</p>
          <h2>{errorCount.toLocaleString()}</h2>{" "}
          <span>Require investigation</span>
        </div>
      </section>

      <section className="logs-section">
        <div className="section-heading">
          <h2>Recent Activity</h2>
          <p>Live logs from CloudPilot-managed containers.</p>
          <button
            className="refresh-logs-btn"
            onClick={fetchLogs}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh Logs"}
          </button>
        </div>

        <div className="logs-filter">
          <label htmlFor="level-filter">Severity</label>

          <select
            id="level-filter"
            value={levelFilter}
            onChange={(event) => setLevelFilter(event.target.value)}
          >
            <option value="ALL">All Levels</option>
            <option value="INFO">Information</option>
            <option value="WARNING">Warnings</option>
            <option value="ERROR">Errors</option>
          </select>
        </div>
      </section>
      {!loading && !error && filteredLogs.length === 0 && (
        <p>No logs found for this filter.</p>
      )}

      <div className="logs-list">
        {filteredLogs.map((log, index) => (
          <div
            className="log-entry"
            key={`${log.container_id}-${log.timestamp}-${index}`}
          >
            <span className={`log-level log-level-${log.level.toLowerCase()}`}>
              {log.level}
            </span>

            <div className="log-details">
              <div className="log-meta">
                <strong>{log.container_name}</strong>
                <span>{new Date(log.timestamp).toLocaleString()}</span>
              </div>

              <p>{log.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Logs;
