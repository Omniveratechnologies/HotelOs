/**
 * Recommended reason chips per target status. The first item is the default
 * reason pre-filled in the confirmation dialog for that action.
 */
const SUGGESTIONS = {
  PREPARING: ["Accepted by kitchen", "Order confirmed", "Ready to prepare"],
  REJECTED: [
    "Item unavailable",
    "Incorrect order details",
    "Customer declined",
  ],
  CANCELLED: [
    "Customer requested cancellation",
    "Duplicate order",
    "Unable to fulfil",
  ],
  READY: ["Food prepared", "Ready for pickup", "Quality checked"],
  READY_TO_SERVE: [
    "Sent to room/table",
    "Handed to service staff",
    "Service dispatch confirmed",
  ],
  SERVED: ["Served to guest", "Order completed", "Guest informed"],
};

function normalizeStatus(status) {
  return String(status ?? "")
    .trim()
    .toUpperCase()
    .replaceAll(" ", "_");
}

export function getReasonSuggestions(status) {
  return SUGGESTIONS[normalizeStatus(status)] || [];
}

export function getDefaultReason(status) {
  return getReasonSuggestions(status)[0] || "";
}
