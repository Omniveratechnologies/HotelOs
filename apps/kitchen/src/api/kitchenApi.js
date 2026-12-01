import { apiFetch } from "@hotelos/api";

/**
 * Kitchen-specific API helpers built on the shared @hotelos/api client.
 *
 * All helpers attach the auth token (so staff/report endpoints have hotel
 * context) and unwrap the standard `{ success, data }` envelope. The kitchen
 * orders endpoints intentionally return bare arrays/objects, so they are
 * passed through unchanged.
 */

function unwrap(payload) {
  if (
    payload &&
    typeof payload === "object" &&
    Object.prototype.hasOwnProperty.call(payload, "data") &&
    payload.success !== undefined
  ) {
    return payload.data;
  }
  return payload;
}

export function kitchenFetch(path, options = {}) {
  return apiFetch(path, { ...options, auth: true }).then(unwrap);
}

export const kitchenOrdersApi = {
  list: () => kitchenFetch("/api/kitchen/orders"),
  create: (payload) =>
    kitchenFetch("/api/kitchen/orders", { method: "POST", body: payload }),
  update: (id, payload) =>
    kitchenFetch(`/api/kitchen/orders/${id}`, {
      method: "PATCH",
      body: payload,
    }),
  updateStatus: (id, status, reason) =>
    kitchenFetch(`/api/kitchen/orders/${id}/status`, {
      method: "PATCH",
      body: { status, reason },
    }),
  history: ({ status, page = 1, limit = 10 } = {}) =>
    apiFetch("/api/kitchen/orders/history", {
      auth: true,
      query: { status, page, limit },
    }),
  remove: (id) =>
    kitchenFetch(`/api/kitchen/orders/${id}`, { method: "DELETE" }),
};

export const kitchenInventoryApi = {
  request: (path, options) => kitchenFetch(`/api/inventory${path}`, options),
  itemCategories: () => kitchenFetch("/api/inventory/items/categories"),
};

export const kitchenStaffApi = {
  request: (path, options) => kitchenFetch(`/api/v1/${path}`, options),
};

export default kitchenFetch;
