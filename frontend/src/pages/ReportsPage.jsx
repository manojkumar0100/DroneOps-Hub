import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchReportSummary } from "../api/reports";
import { fetchMissions } from "../api/missions";
import StatusPill from "../components/StatusPill";
import { Link } from "react-router-dom";

function fmtKm(km) {
  if (km == null) return "—";
  return `${Number(km).toFixed(3)} km`;
}
function fmtDuration(sec) {
  if (!sec) return "0m";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function ReportsPage() {
  const [orgId, setOrgId] = useState("");
  const [siteId, setSiteId] = useState(""); // optional
  const [from, setFrom] = useState(""); // ISO string or YYYY-MM-DD
  const [to, setTo] = useState("");

  // Summary API
  const summaryQuery = useQuery({
    queryKey: ["reports", "summary", { orgId, siteId, from, to }],
    queryFn: () => fetchReportSummary({ orgId, siteId, from, to })
  });

  // Recent missions list for quick drill-down
  const missionsQuery = useQuery({
    queryKey: ["missions", { page: 1, limit: 15, status: "", q: "" }],
    queryFn: () => fetchMissions({ page: 1, limit: 15, status: "", q: "" })
  });

  const summary = summaryQuery.data;
  const missions = missionsQuery.data?.items || [];

  const byStatus = useMemo(() => summary?.byStatus || {}, [summary]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="mb-4">
        <div className="text-2xl font-semibold">Reports</div>
      </div>

      {/* Filters */}
      {/* <div className="bg-white border rounded-xl shadow-sm p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-sm text-gray-600">Org</label>
            <input
              value={orgId}
              onChange={(e) => setOrgId(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">Site (optional)</label>
            <input
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              placeholder="site_default"
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">From (optional)</label>
            <input
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="2026-01-01T00:00:00.000Z"
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">To (optional)</label>
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="2026-02-01T00:00:00.000Z"
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>
        </div>

        <div className="text-xs text-gray-500 mt-2">
          Tip: You can leave dates empty to get all-time stats (for org/site).
        </div>
      </div> */}

      {/* Loading/Error */}
      {summaryQuery.isLoading && <div className="text-gray-600 mb-3">Loading summary…</div>}
      {summaryQuery.isError && (
        <div className="text-red-600 mb-3">Failed to load reports summary. Check backend.</div>
      )}

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-white border rounded-xl shadow-sm p-4">
            <div className="text-sm text-gray-600">Total Missions</div>
            <div className="text-2xl font-semibold">{summary.totalMissions}</div>
          </div>

          <div className="bg-white border rounded-xl shadow-sm p-4">
            <div className="text-sm text-gray-600">Completion Rate</div>
            <div className="text-2xl font-semibold">{summary.completionRatePct}%</div>
            <div className="text-xs text-gray-500 mt-1">
              Completed: {summary.completedMissions} • Aborted: {summary.abortedMissions}
            </div>
          </div>

          <div className="bg-white border rounded-xl shadow-sm p-4">
            <div className="text-sm text-gray-600">Total Distance</div>
            <div className="text-2xl font-semibold">{fmtKm(summary.totalDistanceKm)}</div>
          </div>

          <div className="bg-white border rounded-xl shadow-sm p-4">
            <div className="text-sm text-gray-600">Total Flight Time</div>
            <div className="text-2xl font-semibold">{fmtDuration(summary.totalDurationSec)}</div>
          </div>
        </div>
      )}

      {/* By Status Breakdown */}
      {summary && (
        <div className="bg-white border rounded-xl shadow-sm p-4 mb-4">
          <div className="font-semibold mb-2">Missions by Status</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(byStatus).length === 0 && (
              <div className="text-sm text-gray-600">No data.</div>
            )}
            {Object.entries(byStatus).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 border rounded-lg px-3 py-2">
                <StatusPill status={k} />
                <div className="text-sm font-semibold">{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent missions table with Report link */}
      <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="font-semibold">Recent Missions</div>
          <div className="text-sm text-gray-600">{missions.length} shown</div>
        </div>

        {missionsQuery.isLoading && <div className="px-4 py-4 text-gray-600">Loading missions…</div>}
        {missionsQuery.isError && <div className="px-4 py-4 text-red-600">Failed to load missions.</div>}

        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left px-4 py-3">Name</th>
                <th className="text-left px-4 py-3">Pattern</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Waypoints</th>
                <th className="text-left px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {missions.map((m) => (
                <tr key={m._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">
                    <Link to={`/missions/${m._id}`} className="underline">
                      {m.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{m.pattern}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={m.status} />
                  </td>
                  <td className="px-4 py-3">{m.totalWaypoints ?? 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link
                        to={`/reports/missions/${m._id}`}
                        className="px-3 py-1.5 rounded-lg border bg-white text-sm"
                      >
                        Report
                      </Link>
                      <Link
                        to={`/missions/${m._id}/monitor`}
                        className="px-3 py-1.5 rounded-lg border bg-white text-sm"
                      >
                        Monitor
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {!missionsQuery.isLoading && missions.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-gray-600" colSpan={5}>
                    No missions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
