import { api } from "../apiFetch.js";

export async function submitLead(payload) {
  return api.post("/api/v1/leads", payload);
}
