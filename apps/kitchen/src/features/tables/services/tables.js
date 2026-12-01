import { apiFetch } from "@hotelos/api";

const tablesPath = "/api/v1/tables";

const unwrap = async (request) => {
  const response = await request;
  return response.data;
};

export const getTables = () => unwrap(apiFetch(tablesPath, { auth: true }));
export const createTable = (table) =>
  unwrap(apiFetch(tablesPath, { method: "POST", auth: true, body: table }));
export const updateTable = (id, table) =>
  unwrap(
    apiFetch(`${tablesPath}/${id}`, {
      method: "PATCH",
      auth: true,
      body: table,
    }),
  );
export const deleteTable = (id) =>
  apiFetch(`${tablesPath}/${id}`, { method: "DELETE", auth: true });

export const downloadTableQr = (id) =>
  apiFetch(`${tablesPath}/${id}/qr`, {
    auth: true,
    responseType: "blob",
  });
