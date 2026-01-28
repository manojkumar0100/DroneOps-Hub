import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchDroneStats, fetchDrones } from "../api/drones";
import StatCard from "../components/StatCard";
import DronesTable from "../components/DronesTable";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import DroneEditModal from "../components/DroneEditModal";
import { patchDrone } from "../api/drones";
import Toast from "../components/Toast";

const STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "AVAILABLE", value: "AVAILABLE" },
  { label: "IN_MISSION", value: "IN_MISSION" },
  { label: "CHARGING", value: "CHARGING" },
  { label: "OFFLINE", value: "OFFLINE" },
];

export default function FleetPage() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;
  const [toastMessage, setToastMessage] = useState("");
  const statsQuery = useQuery({
    queryKey: ["drones", "stats"],
    queryFn: fetchDroneStats,
    refetchInterval: 30000, // refetch every 30 seconds instead
  });

  const [editOpen, setEditOpen] = useState(false);
  const [selectedDrone, setSelectedDrone] = useState(null);
  const qc = useQueryClient();

  const dronesQuery = useQuery({
    queryKey: ["drones", { page, limit, status, q }],
    queryFn: () => fetchDrones({ page, limit, status, q }),
    keepPreviousData: true,
    refetchInterval: 30000, // refetch every 30 seconds instead
  });

  const patchMut = useMutation({
    mutationFn: ({ id, payload }) => patchDrone(id, payload),
    onSuccess: async () => {
      // refresh everything Step 1 depends on
      await qc.invalidateQueries({ queryKey: ["drones"] });
      await qc.invalidateQueries({ queryKey: ["dronesStats"] }); // if you use stats query
      setEditOpen(false);
      setSelectedDrone(null);
    },
    onError: (err) => {
      const msg = err?.response?.data?.error || "Failed to update drone";
      setToastMessage(msg);
    },
  });

  const stats = statsQuery.data;
  const list = dronesQuery.data;

  const totalPages = useMemo(() => {
    if (!list?.total) return 1;
    return Math.max(1, Math.ceil(list.total / limit));
  }, [list, limit]);

  function applyFilters() {
    setPage(1);
    dronesQuery.refetch();
    statsQuery.refetch();
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <Toast
        message={toastMessage}
        type="error"
        onClose={() => setToastMessage("")}
      />
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Fleet Dashboard</h1>
        <p className="text-gray-600 mt-1">Live drone inventory and health</p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <StatCard label="Total" value={stats?.total ?? "—"} />
        <StatCard label="Available" value={stats?.byStatus?.AVAILABLE ?? "—"} />
        <StatCard
          label="In Mission"
          value={stats?.byStatus?.IN_MISSION ?? "—"}
        />
        <StatCard label="Charging" value={stats?.byStatus?.CHARGING ?? "—"} />
        <StatCard label="Offline" value={stats?.byStatus?.OFFLINE ?? "—"} />
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 mb-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Filters</h3>
        <div className="flex flex-col md:flex-row gap-4 md:items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by drone name (e.g., DR-001)"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            />
          </div>

          <div className="w-full md:w-48">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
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
            className="px-6 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition shadow-sm"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Loading / Error */}
      {(statsQuery.isLoading || dronesQuery.isLoading) && (
        <div className="text-center py-8 text-gray-600">Loading…</div>
      )}
      {(statsQuery.isError || dronesQuery.isError) && (
        <div className="text-center py-8 rounded-lg bg-red-50 border border-red-200 text-red-700">
          Failed to load. Check backend is running at{" "}
          {import.meta.env.VITE_API_BASE_URL}.
        </div>
      )}

      {/* Table */}
      <DronesTable
        drones={list?.items || []}
        onEdit={(drone) => {
          setSelectedDrone(drone);
          setEditOpen(true);
        }}
      />

      {/* Pagination */}
      <div className="flex items-center justify-between mt-6">
        <div className="text-sm text-gray-600">
          Page {page} of {totalPages} •{" "}
          <span className="font-medium text-gray-900">
            Total {list?.total ?? 0}
          </span>
        </div>

        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            Prev
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            Next
          </button>
        </div>
      </div>
      <DroneEditModal
        open={editOpen}
        drone={selectedDrone}
        isSaving={patchMut.isPending}
        onClose={() => {
          if (patchMut.isPending) return;
          setEditOpen(false);
          setSelectedDrone(null);
        }}
        onSubmit={(payload) => {
          if (!selectedDrone?._id) return;
          patchMut.mutate({ id: selectedDrone._id, payload });
        }}
      />
    </div>
  );
}
