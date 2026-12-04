import { apiFetch } from "@hotelos/api";

const DESIGNATIONS_API = "/api/v1/staffManagement/designations";

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined)
      query.set(key, value);
  });
  return query.toString();
};

const request = (path = "", options = {}) =>
  apiFetch(`${DESIGNATIONS_API}${path}`, { ...options, auth: true });

const jsonOptions = (method, body) => ({
  method,
  body: JSON.stringify(body),
});

export const fetchDesignations = (params, signal) =>
  request(`?${buildQuery(params)}`, { signal });

export const fetchDesignationStats = async () => (await request("/stats")).data;

export const createDesignation = (values) =>
  request("", jsonOptions("POST", values));

export const updateDesignation = (id, values) =>
  request(`/${id}`, jsonOptions("PUT", values));

export const deleteDesignation = (id) =>
  request(`/${id}`, { method: "DELETE" });
