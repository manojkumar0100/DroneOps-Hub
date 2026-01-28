import { api } from "./client";

export async function fetchDroneStats() {
  const res = await api.get("/api/drones/stats");
  return res.data;
}

export async function fetchDrones({ page = 1, limit = 20, status = "", q = "" }) {
  const params = { page, limit };
  if (status) params.status = status;
  if (q) params.q = q;

  const res = await api.get("/api/drones", { params });
  return res.data; // { page, limit, total, items }
}

export async function patchDrone(id, payload) {
  const res = await api.patch(`/api/drones/${id}`, payload);
  return res.data;
}
