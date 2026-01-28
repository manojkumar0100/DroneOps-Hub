import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { fetchMissionReport } from "../api/reports";
import StatusPill from "../components/StatusPill";

function fmtDuration(sec) {
  if (!sec) return "0s";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function MissionReportPage() {
  const { id } = useParams();

  const q = useQuery({
    queryKey: ["reports", "mission", id],
    queryFn: () => fetchMissionReport(id)
  });

  const r = q.data;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl font-semibold">Mission Report</div>
        </div>
        <div className="flex gap-2">
          <Link to="/reports" className="px-3 py-2 rounded-lg border bg-white text-sm">
            Back to Reports
          </Link>
          <Link to={`/missions/${id}`} className="px-3 py-2 rounded-lg border bg-white text-sm">
            Mission
          </Link>
          <Link to={`/missions/${id}/monitor`} className="px-3 py-2 rounded-lg bg-gray-900 text-white text-sm">
            Monitor
          </Link>
        </div>
      </div>

      {q.isLoading && <div className="text-gray-600">Loading…</div>}
      {q.isError && <div className="text-red-600">Failed to load mission report.</div>}

      {r && (
        <div className="bg-white border rounded-xl shadow-sm p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xl font-semibold">{r.name}</div>
              <div className="text-sm text-gray-600 mt-1">
                Pattern: <span className="font-medium">{r.pattern}</span>
              </div>
              <div className="mt-2">
                <StatusPill status={r.status} />
              </div>
            </div>

            <div className="text-sm text-gray-600">
              <div>Started: {r.startedAt ? new Date(r.startedAt).toLocaleString() : "—"}</div>
              <div>Ended: {r.endedAt ? new Date(r.endedAt).toLocaleString() : "—"}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-4">
            <div className="border rounded-xl p-3">
              <div className="text-sm text-gray-600">Duration</div>
              <div className="text-xl font-semibold">{fmtDuration(r.durationSec)}</div>
            </div>

            <div className="border rounded-xl p-3">
              <div className="text-sm text-gray-600">Distance</div>
              <div className="text-xl font-semibold">{r.distanceKm} km</div>
              <div className="text-xs text-gray-500">{r.distanceM} m</div>
            </div>

            <div className="border rounded-xl p-3">
              <div className="text-sm text-gray-600">Progress</div>
              <div className="text-xl font-semibold">{r.progressPct}%</div>
              <div className="text-xs text-gray-500">
                {r.completedWaypoints}/{r.totalWaypoints} waypoints
              </div>
            </div>

            <div className="border rounded-xl p-3">
              <div className="text-sm text-gray-600">Battery Used</div>
              <div className="text-xl font-semibold">
                {r.battery?.usedPct == null ? "—" : `${r.battery.usedPct}%`}
              </div>
              <div className="text-xs text-gray-500">
                start: {r.battery?.startPct ?? "—"}% • end: {r.battery?.endPct ?? "—"}%
              </div>
            </div>
          </div>

          {/* Params snapshot */}
          <div className="mt-5">
            <div className="font-semibold mb-2">Mission Parameters</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="border rounded-xl p-3">
                <div className="text-sm text-gray-600">Altitude</div>
                <div className="text-base font-semibold">{r.params?.altitudeM ?? "—"} m</div>
              </div>
              <div className="border rounded-xl p-3">
                <div className="text-sm text-gray-600">Overlap</div>
                <div className="text-base font-semibold">{r.params?.overlapPct ?? "—"}%</div>
              </div>
              <div className="border rounded-xl p-3">
                <div className="text-sm text-gray-600">Speed</div>
                <div className="text-base font-semibold">{r.params?.speedMps ?? "—"} m/s</div>
              </div>
              <div className="border rounded-xl p-3 md:col-span-3">
                <div className="text-sm text-gray-600">Sensors</div>
                <div className="text-base font-semibold">
                  {(r.params?.capture?.sensors || []).join(", ") || "—"}
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="mt-5">
            <div className="font-semibold mb-2">Timeline</div>
            <div className="border rounded-xl overflow-hidden">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="text-left px-3 py-2">Time</th>
                    <th className="text-left px-3 py-2">Type</th>
                    <th className="text-left px-3 py-2">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(r.timeline || []).map((e, idx) => (
                    <tr key={`${e.type}-${idx}`}>
                      <td className="px-3 py-2 text-gray-700">{new Date(e.ts).toLocaleString()}</td>
                      <td className="px-3 py-2">{e.type}</td>
                      <td className="px-3 py-2 text-gray-700">{e.message}</td>
                    </tr>
                  ))}
                  {(r.timeline || []).length === 0 && (
                    <tr>
                      <td className="px-3 py-4 text-gray-600" colSpan={3}>
                        No events.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Raw JSON (optional helper for debugging) */}
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-gray-700">Raw JSON</summary>
            <pre className="mt-2 text-xs bg-gray-50 border rounded-lg p-3 overflow-auto">
              {JSON.stringify(r, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
}
