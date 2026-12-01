import { apiFetch } from "@hotelos/api";

const ATTENDANCE_API = "/api/v1/attendance";

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined)
      query.set(key, value);
  });
  return query.toString();
};

const request = (path = "", options = {}) =>
  apiFetch(`${ATTENDANCE_API}${path}`, { ...options, auth: true });

export const fetchAttendance = (params, signal) =>
  request(`?${buildQuery(params)}`, { signal });

export const fetchAttendanceStats = async (params, signal) =>
  (await request(`/stats?${buildQuery(params)}`, { signal })).data;

export const fetchAttendanceTrend = async (params, signal) =>
  (await request(`/trend?${buildQuery(params)}`, { signal })).data;

export const fetchAttendanceActivity = async (limit = 5, signal) =>
  (await request(`/activity?limit=${limit}`, { signal })).data;

export const fetchAttendanceDetail = async (id) =>
  (await request(`/${id}`)).data;

export const correctAttendance = (id, values) =>
  request(`/${id}`, {
    method: "PATCH",
    body: JSON.stringify(values),
  });

export const downloadAttendanceCsv = async (params) => {
  const blob = await apiFetch(
    `${ATTENDANCE_API}/export?${buildQuery(params)}`,
    {
      auth: true,
      responseType: "blob",
    },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "attendance-history.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
