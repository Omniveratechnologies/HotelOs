import { api } from "../apiFetch.js";

export async function submitLead(payload) {
  return api.post("/api/v1/leads", payload);
}

export async function fetchLeads(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v),
  ).toString();
  const res = await api.get(`/api/v1/leads${query ? `?${query}` : ""}`, {
    auth: true,
  });
  return res.leads || [];
}

export async function updateLead(leadId, payload) {
  const res = await api.patch(`/api/v1/leads/${leadId}`, payload, {
    auth: true,
  });
  return res.lead;
}
