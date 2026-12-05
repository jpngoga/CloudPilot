import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const storedSettings = JSON.parse(
        localStorage.getItem("cloudpilot-settings") || "{}",
      );

      return Boolean(storedSettings.darkMode);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const syncTheme = () => {
      try {
        const storedSettings = JSON.parse(
          localStorage.getItem("cloudpilot-settings") || "{}",
        );

        setDarkMode(Boolean(storedSettings.darkMode));
      } catch {
        setDarkMode(false);
      }
    };

    window.addEventListener("cloudpilot-settings-updated", syncTheme);
    window.addEventListener("storage", syncTheme);

    return () => {
      window.removeEventListener("cloudpilot-settings-updated", syncTheme);
      window.removeEventListener("storage", syncTheme);
    };
  }, []);

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="dashboard-layout" data-theme={darkMode ? "dark" : "light"}>
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={closeSidebar} />
      )}

      <div className="dashboard-content">
        <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />

        <main className="dashboard-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
