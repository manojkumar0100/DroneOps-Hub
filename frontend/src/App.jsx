import { Routes, Route, Navigate, Link, NavLink } from "react-router-dom";
import FleetPage from "./pages/FleetPage";
import MissionsPage from "./pages/MissionsPage";
import NewMissionPage from "./pages/NewMissionPage";
import MissionDetailPage from "./pages/MissionDetailPage";
import MissionMonitorPage from "./pages/MissionMonitorPage";
import ReportsPage from "./pages/ReportsPage";
import MissionReportPage from "./pages/MissionReportPage";

function TopNav() {
  const base =
    "px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition border-b-2 border-transparent hover:border-gray-900";
  const active = "text-gray-900 border-b-2 border-gray-900";

  return (
    <div className="border-b border-gray-200 bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-bold text-xl text-gray-900 tracking-tight">
          DroneOps Hub
        </Link>

        <div className="flex gap-6">
          <NavLink
            to="/fleet"
            className={({ isActive }) => `${base} ${isActive ? active : ""}`}
          >
            Fleet
          </NavLink>
          <NavLink
            to="/missions"
            className={({ isActive }) => `${base} ${isActive ? active : ""}`}
          >
            Missions
          </NavLink>
          <NavLink
            to="/reports"
            className={({ isActive }) => `${base} ${isActive ? active : ""}`}
          >
            Reports
          </NavLink>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <TopNav />
      <Routes>
        <Route path="/fleet" element={<Navigate to="/" replace />} />
        <Route path="/" element={<FleetPage />} />
        <Route path="/missions" element={<MissionsPage />} />
        <Route path="/missions/new" element={<NewMissionPage />} />
        <Route path="/missions/:id" element={<MissionDetailPage />} />
        <Route path="/missions/:id/monitor" element={<MissionMonitorPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/reports/missions/:id" element={<MissionReportPage />} />
        <Route
          path="*"
          element={<div className="max-w-6xl mx-auto px-4 py-6">Not found</div>}
        />
      </Routes>
    </div>
  );
}
