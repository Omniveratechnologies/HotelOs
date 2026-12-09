import { api } from "../apiFetch.js";

export async function fetchOutlets() {
  const res = await api.get("/api/v1/outlets", { auth: true });
  return res.outlets || [];
}

export async function createOutlet(payload) {
  const res = await api.post("/api/v1/outlets", payload, { auth: true });
  return res.outlet;
}

export async function updateOutlet(outletId, payload) {
  const res = await api.patch(`/api/v1/outlets/${outletId}`, payload, {
    auth: true,
  });
  return res.outlet;
}

export async function deleteOutlet(outletId) {
  return api.delete(`/api/v1/outlets/${outletId}`, { auth: true });
}
