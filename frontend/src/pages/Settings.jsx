import { apiFetch } from "../lib/api";
import { useEffect, useState } from "react";
import "./Settings.css";

function Settings() {
  const [activeSection, setActiveSection] = useState("general");
  const [backendEnvironment, setBackendEnvironment] = useState("");
  const [environmentLoading, setEnvironmentLoading] = useState(true);
  const [environmentError, setEnvironmentError] = useState("");

  useEffect(() => {
    const loadEnvironment = async () => {
      try {
        const response = await apiFetch("http://localhost:8000/environment");

        if (!response.ok) {
          throw new Error("Unable to retrieve environment");
        }

        const data = await response.json();
        setBackendEnvironment(data.environment || "Unknown");
      } catch (error) {
        setEnvironmentError("Unable to connect to the backend environment.");
      } finally {
        setEnvironmentLoading(false);
      }
    };

    loadEnvironment();
  }, []);
  const [settings, setSettings] = useState(() => {
    const defaults = {
      workspaceName: "CloudPilot",
      environment: "Development",
      adminName: "Administrator",
      email: "",
      emailAlerts: true,
      deploymentAlerts: true,
      systemAlerts: true,
      darkMode: false,
    };

    try {
      const storedSettings = localStorage.getItem("cloudpilot-settings");

      return storedSettings
        ? { ...defaults, ...JSON.parse(storedSettings) }
        : defaults;
    } catch {
      return defaults;
    }
  });

  const [saved, setSaved] = useState(false);

  const updateSetting = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
    setSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem("cloudpilot-settings", JSON.stringify(settings));

    window.dispatchEvent(new Event("cloudpilot-settings-updated"));

    setSaved(true);
  };

  const navigation = [
    { id: "general", icon: "⚙", label: "General" },
    { id: "account", icon: "♙", label: "Account" },
    { id: "notifications", icon: "♢", label: "Notifications" },
    { id: "infrastructure", icon: "▦", label: "Infrastructure" },
    { id: "appearance", icon: "◐", label: "Appearance" },
  ];

  return (
    <div className="settings-page">
      <header className="settings-header">
        <div>
          <span className="settings-eyebrow">WORKSPACE MANAGEMENT</span>
          <h1>Settings</h1>
          <p>Configure your CloudPilot workspace and platform preferences.</p>
        </div>

        <span className="settings-status">Workspace active</span>
      </header>

      <div className="settings-layout">
        <aside className="settings-navigation">
          <p className="settings-nav-label">PREFERENCES</p>

          {navigation.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`settings-nav-item ${
                activeSection === item.id ? "active" : ""
              }`}
              onClick={() => {
                setActiveSection(item.id);
                setSaved(false);
              }}
            >
              <span className="settings-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </aside>

        <main className="settings-content">
          {activeSection === "general" && (
            <>
              <div className="settings-content-header">
                <h2>General Settings</h2>
                <p>
                  Manage your workspace identity and environment configuration.
                </p>
              </div>

              <section className="settings-section">
                <h3>Workspace Information</h3>
                <p className="settings-section-description">
                  Basic information used to identify your CloudPilot workspace.
                </p>

                <div className="settings-form-grid">
                  <div className="settings-field">
                    <label htmlFor="workspaceName">Workspace Name</label>
                    <input
                      id="workspaceName"
                      value={settings.workspaceName}
                      onChange={(e) =>
                        updateSetting("workspaceName", e.target.value)
                      }
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="environment">Environment</label>
                    <input
                      id="environment"
                      value={
                        environmentLoading
                          ? "Loading..."
                          : environmentError
                            ? "Unavailable"
                            : backendEnvironment
                      }
                      readOnly
                    />

                    {environmentError && (
                      <p className="settings-section-description">
                        {environmentError}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className="settings-section">
                <h3>Workspace Overview</h3>
                <p className="settings-section-description">
                  Your platform workspace configuration.
                </p>

                <div className="settings-info-card">
                  <h4>CloudPilot Infrastructure Management</h4>
                  <p>
                    Manage deployments, containers, infrastructure resources and
                    system logs from one centralized workspace.
                  </p>
                </div>
              </section>

              <div className="settings-actions">
                <button
                  className="settings-btn settings-btn-primary"
                  type="button"
                  onClick={handleSave}
                >
                  {saved ? "Changes Saved ✓" : "Save Changes"}{" "}
                </button>
              </div>
            </>
          )}
          {activeSection === "account" && (
            <>
              <div className="settings-content-header">
                <h2>Account Settings</h2>
                <p>Manage your administrator profile information.</p>
              </div>

              <section className="settings-section">
                <h3>Administrator Profile</h3>
                <p className="settings-section-description">
                  Update the profile details associated with your workspace.
                </p>

                <div className="settings-form-grid">
                  <div className="settings-field">
                    <label htmlFor="adminName">Display Name</label>
                    <input
                      id="adminName"
                      value={settings.adminName}
                      onChange={(e) =>
                        updateSetting("adminName", e.target.value)
                      }
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="adminEmail">Email Address</label>
                    <input
                      id="adminEmail"
                      type="email"
                      placeholder="admin@example.com"
                      value={settings.email}
                      onChange={(e) => updateSetting("email", e.target.value)}
                    />
                    <small>Used for administrator notifications.</small>
                  </div>
                </div>
              </section>

              <section className="settings-section">
                <h3>Account Information</h3>
                <div className="settings-info-card">
                  <h4>Administrator Access</h4>
                  <p>
                    Your current interface profile is configured as an
                    administrator. This page does not change backend
                    authentication permissions.
                  </p>
                </div>
              </section>

              <div className="settings-actions">
                <button
                  className="settings-btn settings-btn-primary"
                  type="button"
                  onClick={handleSave}
                >
                  {saved ? "Changes Saved ✓" : "Save Changes"}{" "}
                </button>
              </div>
            </>
          )}
          {activeSection === "notifications" && (
            <>
              <div className="settings-content-header">
                <h2>Notification Preferences</h2>
                <p>
                  Choose which platform events you want to receive alerts about.
                </p>
              </div>

              <section className="settings-section">
                <h3>System Notifications</h3>
                <p className="settings-section-description">
                  Control the notification preferences for your workspace.
                </p>

                <div className="settings-option">
                  <div className="settings-option-info">
                    <h4>Email Notifications</h4>
                    <p>Receive platform notifications through email.</p>
                  </div>

                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.emailAlerts}
                      onChange={(e) =>
                        updateSetting("emailAlerts", e.target.checked)
                      }
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>

                <div className="settings-option">
                  <div className="settings-option-info">
                    <h4>Deployment Alerts</h4>
                    <p>Receive alerts when deployments change status.</p>
                  </div>

                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.deploymentAlerts}
                      onChange={(e) =>
                        updateSetting("deploymentAlerts", e.target.checked)
                      }
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>

                <div className="settings-option">
                  <div className="settings-option-info">
                    <h4>System Alerts</h4>
                    <p>Receive notifications about infrastructure events.</p>
                  </div>

                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.systemAlerts}
                      onChange={(e) =>
                        updateSetting("systemAlerts", e.target.checked)
                      }
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </section>

              <div className="settings-actions">
                <button
                  className="settings-btn settings-btn-primary"
                  type="button"
                  onClick={handleSave}
                >
                  {saved ? "Preferences Saved ✓" : "Save Preferences"}{" "}
                </button>
              </div>
            </>
          )}
          {activeSection === "infrastructure" && (
            <>
              <div className="settings-content-header">
                <h2>Infrastructure Configuration</h2>
                <p>
                  Review the services and infrastructure powering CloudPilot.
                </p>
              </div>

              <section className="settings-section">
                <h3>Platform Services</h3>
                <p className="settings-section-description">
                  Current development environment configuration.
                </p>

                <div className="settings-form-grid">
                  <div className="settings-field">
                    <label>Backend API</label>
                    <input value="http://localhost:8000" disabled />
                    <small>FastAPI development endpoint.</small>
                  </div>

                  <div className="settings-field">
                    <label>Frontend</label>
                    <input value="React + Vite" disabled />
                    <small>CloudPilot web application.</small>
                  </div>

                  <div className="settings-field">
                    <label>Container Platform</label>
                    <input value="Docker" disabled />
                    <small>Container management integration.</small>
                  </div>

                  <div className="settings-field">
                    <label>Database</label>
                    <input value="SQLite" disabled />
                    <small>Current application database configuration.</small>
                  </div>
                </div>
              </section>

              <section className="settings-section">
                <h3>Infrastructure Overview</h3>
                <div className="settings-info-card">
                  <h4>Development Configuration</h4>
                  <p>
                    CloudPilot currently uses a FastAPI backend, React frontend,
                    Docker integration and SQLite persistence. These details are
                    informational and are not editable from this page.
                  </p>
                </div>
              </section>
            </>
          )}
          {activeSection === "appearance" && (
            <>
              <div className="settings-content-header">
                <h2>Appearance</h2>
                <p>
                  Customize the visual experience of your CloudPilot workspace.
                </p>
              </div>

              <section className="settings-section">
                <h3>Interface Preferences</h3>
                <p className="settings-section-description">
                  Manage your preferred workspace appearance.
                </p>

                <div className="settings-option">
                  <div className="settings-option-info">
                    <h4>Dark Mode Preference</h4>
                    <p>
                      Save your preference for a future dark-mode interface.
                    </p>
                  </div>

                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.darkMode}
                      onChange={(e) =>
                        updateSetting("darkMode", e.target.checked)
                      }
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </section>

              <section className="settings-section">
                <h3>CloudPilot Theme</h3>
                <div className="settings-info-card">
                  <h4>Navy & Light Blue</h4>
                  <p>
                    Your workspace uses CloudPilot's navy and light-blue visual
                    identity with Montserrat typography.
                  </p>
                </div>
              </section>

              <div className="settings-actions">
                <button
                  className="settings-btn settings-btn-primary"
                  type="button"
                  onClick={handleSave}
                >
                  Save Preferences
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default Settings;
