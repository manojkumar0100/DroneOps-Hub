import { api } from "./client";

export async function createMission(payload) {
  const res = await api.post("/api/missions", payload);
  return res.data;
}

export async function fetchMissions({ page = 1, limit = 20, status = "", q = "" }) {
  const params = { page, limit };
  if (status) params.status = status;
  if (q) params.q = q;

  const res = await api.get("/api/missions", { params });
  return res.data; // { page, limit, total, items }
}

export async function fetchMissionById(id) {
  const res = await api.get(`/api/missions/${id}`);
  return res.data; // mission + waypointsCount + recentEvents
}

export async function generateMissionPath(id) {
  const res = await api.post(`/api/missions/${id}/generate-path`);
  return res.data; // { missionId, status, totalWaypoints }
}

export async function startMission(id, payload = {}) {
  const res = await api.post(`/api/missions/${id}/start`, payload);
  return res.data;
}

export async function pauseMission(id) {
  const res = await api.post(`/api/missions/${id}/pause`);
  return res.data;
}

export async function resumeMission(id) {
  const res = await api.post(`/api/missions/${id}/resume`);
  return res.data;
}

export async function abortMission(id, reason) {
  const res = await api.post(`/api/missions/${id}/abort`, { reason });
  return res.data;
}

