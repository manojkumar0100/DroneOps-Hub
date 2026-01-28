import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapContainer, TileLayer, Polygon, Polyline, Marker, Popup } from "react-leaflet";
import L from "leaflet";

import StatusPill from "../components/StatusPill";
import { getSocket } from "../api/socket";
import {
  fetchMissionById,
  startMission,
  pauseMission,
  resumeMission,
  abortMission
} from "../api/missions";

// Fix default marker icon issue in Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
});

function toLatLngRing(coordsRingLngLat) {
  // input: [[lng,lat],...]
  return (coordsRingLngLat || []).map(([lng, lat]) => [lat, lng]);
}

function pct(completed, total) {
  if (!total) return 0;
  return Math.min(100, Math.max(0, (completed / total) * 100));
}

export default function MissionMonitorPage() {
  const { id } = useParams();
  const qc = useQueryClient();

  const [telemetry, setTelemetry] = useState(null);

  const missionQuery = useQuery({
    queryKey: ["mission", id],
    queryFn: () => fetchMissionById(id),
    refetchInterval: 5000 // keeps UI consistent if you refresh or socket disconnects
  });

  const m = missionQuery.data;

  // Derived geometry for map
  const polygonRingLatLng = useMemo(() => {
    const ring = m?.area?.coordinates?.[0];
    return ring ? toLatLngRing(ring) : null;
  }, [m]);

  const plannedPathLatLng = useMemo(() => {
    // We don't fetch all waypoints in step 3 UI yet (for performance).
    // We'll just show polygon as planned boundary for now.
    // Later we can add API to fetch waypoints polyline.
    return null;
  }, [m]);

  // Socket join/leave
  useEffect(() => {
    if (!id) return;

    const socket = getSocket();

    socket.emit("mission:join", { missionId: id });

    const onTelemetry = (data) => {
      if (data?.missionId === id) setTelemetry(data);
    };

    socket.on("mission:telemetry", onTelemetry);

    return () => {
      socket.off("mission:telemetry", onTelemetry);
      socket.emit("mission:leave", { missionId: id });
    };
  }, [id]);

  const startMut = useMutation({
    mutationFn: () => startMission(id, { stepMs: 12000 }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["mission", id] });
      await qc.invalidateQueries({ queryKey: ["missions"] });
      await qc.invalidateQueries({ queryKey: ["drones"] });
    }
  });

  const pauseMut = useMutation({
    mutationFn: () => pauseMission(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["mission", id] });
      await qc.invalidateQueries({ queryKey: ["missions"] });
    }
  });

  const resumeMut = useMutation({
    mutationFn: () => resumeMission(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["mission", id] });
      await qc.invalidateQueries({ queryKey: ["missions"] });
    }
  });

  const abortMut = useMutation({
    mutationFn: () => abortMission(id, "Aborted by operator"),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["mission", id] });
      await qc.invalidateQueries({ queryKey: ["missions"] });
      await qc.invalidateQueries({ queryKey: ["drones"] });
    }
  });

  const status = telemetry?.status || m?.status || "—";
  const total = telemetry?.totalWaypoints ?? m?.totalWaypoints ?? 0;
  const completed = telemetry?.completedWaypoints ?? m?.completedWaypoints ?? 0;
  const progressPct = telemetry?.progressPct ?? pct(completed, total);
  const etaSec = telemetry?.etaSec ?? null;
  const batteryPct = telemetry?.batteryPct ?? null;

  const droneLat = telemetry?.lat;
  const droneLng = telemetry?.lng;

  const center = useMemo(() => {
    if (droneLat && droneLng) return [droneLat, droneLng];
    if (polygonRingLatLng?.length) return polygonRingLatLng[0];
    return [12.9716, 77.5946];
  }, [droneLat, droneLng, polygonRingLatLng]);

  const canStart = status === "READY";
  const canPause = status === "IN_PROGRESS";
  const canResume = status === "PAUSED";
  const canAbort = ["IN_PROGRESS", "PAUSED", "READY"].includes(status);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl font-semibold">Mission Monitor</div>
        </div>
        <div className="flex gap-2">
          <Link to={`/missions/${id}`} className="px-3 py-2 rounded-lg border bg-white text-sm">
            Back
          </Link>
        </div>
      </div>

      {missionQuery.isLoading && <div className="text-gray-600">Loading…</div>}
      {missionQuery.isError && <div className="text-red-600">Failed to load mission.</div>}

      {m && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left: Map */}
          <div className="lg:col-span-2 bg-white border rounded-xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <div className="font-semibold">{m.name}</div>
              <StatusPill status={status} />
            </div>

            <div className="h-[520px]">
              <MapContainer center={center} zoom={15} style={{ height: "100%", width: "100%" }}>
                <TileLayer
                  attribution='&copy; OpenStreetMap contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {polygonRingLatLng && (
                  <Polygon positions={polygonRingLatLng} />
                )}

                {plannedPathLatLng && (
                  <Polyline positions={plannedPathLatLng} />
                )}

                {droneLat && droneLng && (
                  <Marker position={[droneLat, droneLng]}>
                    <Popup>
                      <div className="text-sm">
                        <div className="font-semibold">Live Drone</div>
                        <div>Battery: {batteryPct ?? "—"}%</div>
                        <div>Progress: {progressPct?.toFixed?.(2) ?? progressPct}%</div>
                      </div>
                    </Popup>
                  </Marker>
                )}
              </MapContainer>
            </div>
          </div>

          {/* Right: Controls + KPIs */}
          <div className="bg-white border rounded-xl shadow-sm p-4">
            <div className="font-semibold mb-3">Live Status</div>

            <div className="grid grid-cols-2 gap-3">
              <div className="border rounded-xl p-3">
                <div className="text-sm text-gray-600">Progress</div>
                <div className="text-xl font-semibold">{Number(progressPct).toFixed(2)}%</div>
              </div>
              <div className="border rounded-xl p-3">
                <div className="text-sm text-gray-600">ETA</div>
                <div className="text-xl font-semibold">
                  {etaSec === null ? "—" : `${Math.floor(etaSec / 60)}m ${etaSec % 60}s`}
                </div>
              </div>
              <div className="border rounded-xl p-3">
                <div className="text-sm text-gray-600">Waypoints</div>
                <div className="text-xl font-semibold">
                  {completed}/{total}
                </div>
              </div>
              <div className="border rounded-xl p-3">
                <div className="text-sm text-gray-600">Battery</div>
                <div className="text-xl font-semibold">
                  {batteryPct === null ? "—" : `${Number(batteryPct).toFixed(1)}%`}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="font-semibold mb-2">Controls</div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={!canStart || startMut.isPending}
                  onClick={() => startMut.mutate()}
                  className="px-3 py-2 rounded-lg bg-gray-900 text-white text-sm disabled:opacity-50"
                >
                  {startMut.isPending ? "Starting…" : "Start"}
                </button>

                <button
                  disabled={!canPause || pauseMut.isPending}
                  onClick={() => pauseMut.mutate()}
                  className="px-3 py-2 rounded-lg border bg-white text-sm disabled:opacity-50"
                >
                  {pauseMut.isPending ? "Pausing…" : "Pause"}
                </button>

                <button
                  disabled={!canResume || resumeMut.isPending}
                  onClick={() => resumeMut.mutate()}
                  className="px-3 py-2 rounded-lg border bg-white text-sm disabled:opacity-50"
                >
                  {resumeMut.isPending ? "Resuming…" : "Resume"}
                </button>

                <button
                  disabled={!canAbort || abortMut.isPending}
                  onClick={() => {
                    const ok = window.confirm("Abort mission?");
                    if (ok) abortMut.mutate();
                  }}
                  className="px-3 py-2 rounded-lg border bg-white text-sm disabled:opacity-50"
                >
                  {abortMut.isPending ? "Aborting…" : "Abort"}
                </button>
              </div>

              {(startMut.isError || pauseMut.isError || resumeMut.isError || abortMut.isError) && (
                <div className="text-sm text-red-600 mt-2">
                  Action failed. Check mission status and backend logs.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
