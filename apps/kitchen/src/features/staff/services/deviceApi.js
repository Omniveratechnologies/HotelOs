import { apiFetch } from "@hotelos/api";

const DEVICES_API = "/api/v1/attendance/devices";

export const SOCKET_ORIGIN = new URL(
  import.meta.env.VITE_API_URL || "http://localhost:5001",
  window.location.origin,
).origin;

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== "" &&
      value !== null &&
      value !== undefined &&
      value !== "ALL"
    )
      query.set(key, value);
  });
  return query.toString();
};

const request = (path = "", options = {}) =>
  apiFetch(`${DEVICES_API}${path}`, { ...options, auth: true });

const json = (method, body) => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const fetchDeviceSummary = (params, signal) =>
  request(`/summary?${buildQuery(params)}`, { signal });

export const fetchDevices = (params, signal) =>
  request(`?${buildQuery(params)}`, { signal });

export const fetchDevice = async (id) => (await request(`/${id}`)).data;

export const createDevice = async (values) =>
  (await request("", json("POST", values))).data;

export const updateDevice = async (id, values) =>
  (await request(`/${id}`, json("PUT", values))).data;

export const deleteDevice = (id) => request(`/${id}`, { method: "DELETE" });

export const regenerateDeviceToken = async (id) =>
  (await request(`/${id}/token`, { method: "POST" })).data;

export const sendDeviceCommand = async (id, type) =>
  (await request(`/${id}/commands`, json("POST", { type }))).data;

export const syncAllDevices = async () =>
  (await request("/sync-all", { method: "POST" })).data;
