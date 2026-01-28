import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchMissionById, generateMissionPath } from "../api/missions";
import StatusPill from "../components/StatusPill";

export default function MissionDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();

  const missionQuery = useQuery({
    queryKey: ["mission", id],
    queryFn: () => fetchMissionById(id)
  });

  const genMutation = useMutation({
    mutationFn: () => generateMissionPath(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["mission", id] });
      await qc.invalidateQueries({ queryKey: ["missions"] });
    }
  });

  const m = missionQuery.data;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl font-semibold">Mission Details</div>
        </div>
        <Link to="/missions" className="px-3 py-2 rounded-lg border bg-white text-sm">
          Back
        </Link>
      </div>

      {missionQuery.isLoading && <div className="text-gray-600">Loading…</div>}
      {missionQuery.isError && (
        <div className="text-red-600">Failed to load mission. Check backend.</div>
      )}

      {m && (
        <div className="bg-white border rounded-xl shadow-sm p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xl font-semibold">{m.name}</div>
              <div className="text-sm text-gray-600 mt-1">
                Pattern: <span className="font-medium">{m.pattern}</span>
              </div>
              <div className="mt-2">
                <StatusPill status={m.status} />
              </div>
            </div>

            <div className="flex gap-2">
    <Link
      to={`/missions/${id}/monitor`}
      className="px-3 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:opacity-90"
    >
      Open Monitor
    </Link>
    <Link
    to={`/reports/missions/${id}`}
    className="px-3 py-2 rounded-lg border bg-white text-sm"
  >
    View Report
  </Link>
    <button
      disabled={!(m.status === "DRAFT" || m.status === "READY") || genMutation.isPending}
      onClick={() => genMutation.mutate()}
      className="px-3 py-2 rounded-lg border bg-white text-sm disabled:opacity-50"
    >
      {genMutation.isPending ? "Generating…" : "Generate Path"}
    </button>
  </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
            <div className="border rounded-xl p-3">
              <div className="text-sm text-gray-600">Waypoints</div>
              <div className="text-xl font-semibold">{m.waypointsCount ?? 0}</div>
            </div>
            <div className="border rounded-xl p-3">
              <div className="text-sm text-gray-600">Altitude</div>
              <div className="text-xl font-semibold">{m.params?.altitudeM ?? "—"} m</div>
            </div>
            <div className="border rounded-xl p-3">
              <div className="text-sm text-gray-600">Overlap</div>
              <div className="text-xl font-semibold">{m.params?.overlapPct ?? "—"}%</div>
            </div>
          </div>

          <div className="mt-5">
            <div className="font-semibold mb-2">Recent Events</div>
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
                  {(m.recentEvents || []).map((e) => (
                    <tr key={e._id}>
                      <td className="px-3 py-2 text-gray-700">
                        {new Date(e.ts).toLocaleString()}
                      </td>
                      <td className="px-3 py-2">{e.type}</td>
                      <td className="px-3 py-2 text-gray-700">{e.message}</td>
                    </tr>
                  ))}
                  {(m.recentEvents || []).length === 0 && (
                    <tr>
                      <td className="px-3 py-4 text-gray-600" colSpan={3}>
                        No events yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {genMutation.isError && (
              <div className="text-sm text-red-600 mt-2">Generate path failed.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
