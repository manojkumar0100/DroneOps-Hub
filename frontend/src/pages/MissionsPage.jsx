import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchMissions, generateMissionPath } from "../api/missions";
import StatusPill from "../components/StatusPill";

const STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "DRAFT", value: "DRAFT" },
  { label: "READY", value: "READY" },
  { label: "IN_PROGRESS", value: "IN_PROGRESS" },
  { label: "PAUSED", value: "PAUSED" },
  { label: "COMPLETED", value: "COMPLETED" },
  { label: "ABORTED", value: "ABORTED" },
];

export default function MissionsPage() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const qc = useQueryClient();

  const missionsQuery = useQuery({
    queryKey: ["missions", { page, limit, status, q }],
    queryFn: () => fetchMissions({ page, limit, status, q }),
    keepPreviousData: true,
  });

  const genPathMutation = useMutation({
    mutationFn: (missionId) => generateMissionPath(missionId),
    onSuccess: async () => {
      // refresh list after generate path changes status -> READY
      await qc.invalidateQueries({ queryKey: ["missions"] });
    },
  });

  const list = missionsQuery.data;

  const totalPages = useMemo(() => {
    if (!list?.total) return 1;
    return Math.max(1, Math.ceil(list.total / limit));
  }, [list, limit]);

  function applyFilters() {
    setPage(1);
    missionsQuery.refetch();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl font-semibold">Missions</div>
        </div>

        <Link
          to="/missions/new"
          className="px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:opacity-90"
        >
          + Create Mission
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white border rounded-xl shadow-sm p-4 mb-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-end">
          <div className="flex-1">
            <label className="text-sm text-gray-600">Search</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search mission name..."
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div className="w-full md:w-60">
            <label className="text-sm text-gray-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-gray-200"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.label} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={applyFilters}
            className="px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:opacity-90"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Loading / Error */}
      {missionsQuery.isLoading && (
        <div className="text-gray-600 mb-3">Loading…</div>
      )}
      {missionsQuery.isError && (
        <div className="text-red-600 mb-3">
          Failed to load missions. Check backend URL:{" "}
          {import.meta.env.VITE_API_BASE_URL}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="font-semibold">Mission List</div>
          <div className="text-sm text-gray-600">
            {list?.items?.length || 0} shown
          </div>
        </div>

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
              {(list?.items || []).map((m) => (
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
                  <td className="px-4 py-3 text-gray-700">
                    {m.totalWaypoints ?? 0}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        disabled={m.status !== "DRAFT" && m.status !== "READY"}
                        onClick={() => genPathMutation.mutate(m._id)}
                        className="px-3 py-1.5 rounded-lg border bg-white text-sm disabled:opacity-50"
                        title="Generates waypoints and sets mission to READY"
                      >
                        Generate Path
                      </button>

                      <Link
                        to={`/missions/${m._id}`}
                        className="px-3 py-1.5 rounded-lg border bg-white text-sm"
                      >
                        View
                      </Link>
                      {/* Monitor */}
                      <Link
                        to={`/missions/${m._id}/monitor`}
                        className="px-3 py-1.5 rounded-lg border bg-white text-sm"
                      >
                        Monitor
                      </Link>

                      {/* Report */}
                      <Link
                        to={`/reports/missions/${m._id}`}
                        className="px-3 py-1.5 rounded-lg border bg-white text-sm"
                      >
                        Report
                      </Link>
                    </div>

                    {genPathMutation.isPending && (
                      <div className="text-xs text-gray-500 mt-1">
                        Generating…
                      </div>
                    )}
                    {genPathMutation.isError && (
                      <div className="text-xs text-red-600 mt-1">
                        Failed to generate.
                      </div>
                    )}
                  </td>
                </tr>
              ))}

              {!missionsQuery.isLoading && (list?.items || []).length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-gray-600" colSpan={5}>
                    No missions found. Create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4">
        <div className="text-sm text-gray-600">
          Page {page} of {totalPages} • Total {list?.total ?? 0}
        </div>

        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-2 rounded-lg border bg-white text-sm disabled:opacity-50"
          >
            Prev
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-2 rounded-lg border bg-white text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
