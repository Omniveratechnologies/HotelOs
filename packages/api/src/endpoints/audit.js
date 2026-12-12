import { api } from "../apiFetch.js";

export async function fetchAuditLogs(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== ""),
  ).toString();
  const res = await api.get(
    `/api/v1/audit/audit-logs${query ? `?${query}` : ""}`,
    { auth: true },
  );
  return res.data || [];
}

export async function fetchAuditStats(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== ""),
  ).toString();
  const res = await api.get(
    `/api/v1/audit/audit-stats${query ? `?${query}` : ""}`,
    { auth: true },
  );
  return res.data || {};
}
