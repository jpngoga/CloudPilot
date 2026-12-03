import { Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import DashboardLayout from "./layouts/DashboardLayout";
import Deployments from "./pages/Deployments";
import Infrastructure from "./pages/Infrastructure";
import Containers from "./pages/Containers";
import Logs from "./pages/Logs";
import Settings from "./pages/Settings";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/deployments" element={<Deployments />} />
        <Route path="/infrastructure" element={<Infrastructure />} />
        <Route path="/infrastructure/:serverId" element={<Infrastructure />} />
        <Route path="/containers" element={<Containers />} />
        <Route path="/logs" element={<Logs />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}

export default App;
