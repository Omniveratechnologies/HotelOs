import { apiFetch } from "@hotelos/api";

const DEPARTMENTS_API = "/api/v1/staffManagement/departments";

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined)
      query.set(key, value);
  });
  return query.toString();
};

const request = (path = "", options = {}) =>
  apiFetch(`${DEPARTMENTS_API}${path}`, { ...options, auth: true });

const jsonOptions = (method, body) => ({
  method,
  body: JSON.stringify(body),
});

export const fetchDepartments = (params, signal) =>
  request(`?${buildQuery(params)}`, { signal });

export const fetchDepartmentStats = async () => (await request("/stats")).data;

export const createDepartment = (values) =>
  request("", jsonOptions("POST", values));

export const updateDepartment = (id, values) =>
  request(`/${id}`, jsonOptions("PUT", values));

export const deleteDepartment = (id) => request(`/${id}`, { method: "DELETE" });

export const fetchDepartmentSummary = async (key, signal) =>
  (await request(`/${encodeURIComponent(key)}/summary`, { signal })).data;

export const fetchDepartmentDesignations = async (key, signal) =>
  (await request(`/${encodeURIComponent(key)}/designations`, { signal })).data;
