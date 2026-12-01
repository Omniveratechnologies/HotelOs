import { apiFetch } from "@hotelos/api";

const STAFF_URL = "/api/v1/staffManagement";

const request = (path = "", options = {}) =>
  apiFetch(`${STAFF_URL}${path}`, { ...options, auth: true });

const json = (method, body) => ({
  method,
  body: JSON.stringify(body),
});

export const addStaffApi = {
  getById: (staffId) => request(`/${staffId}`),

  update: (staffId, payload) => request(`/${staffId}`, json("PUT", payload)),

  departments: () => request("/departments"),

  designations: (departmentId) => {
    if (!departmentId) return Promise.resolve({ success: true, data: [] });

    return request(
      `/designations?departmentId=${encodeURIComponent(departmentId)}`,
    );
  },

  shifts: () => request("/shifts"),

  nextCode: () => request("/next-code"),

  staffList: (search = "") =>
    request(`?limit=100&search=${encodeURIComponent(search)}`),

  create: (payload) => request("", json("POST", payload)),

  uploadPhoto: (staffId, file) => {
    const body = new FormData();
    body.append("photo", file);
    return request(`/${staffId}/photo`, { method: "POST", body });
  },

  registerFace: (staffId, embeddingRef) =>
    request(`/${staffId}/face`, json("POST", { embeddingRef })),
};
