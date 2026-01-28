import { api } from "./client";

export async function fetchReportSummary({ orgId = "org_default", siteId = "", from = "", to = "" } = {}) {
  const params = {};
  if (orgId) params.orgId = orgId;
  if (siteId) params.siteId = siteId;
  if (from) params.from = from;
  if (to) params.to = to;
  const res = await api.get("/api/reports/summary", { params });
  return res.data;
}

export async function fetchMissionReport(missionId) {
  const res = await api.get(`/api/reports/missions/${missionId}`);
  return res.data;
}
