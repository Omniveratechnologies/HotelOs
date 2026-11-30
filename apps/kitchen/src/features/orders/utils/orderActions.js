/**
 * Order status → next-action configuration.
 *
 * Kept as data only; the OrderCard renders each action with the shared Button
 * using `variant`. The exact status strings are preserved because the kitchen
 * display board matches on them.
 */
const Actions = {
  NEW: {
    buttons: [
      {
        label: "✓ ACCEPT",
        nextStatus: "PREPARING",
        variant: "primary",
      },
      {
        label: "✕ REJECT",
        nextStatus: "REJECTED",
        variant: "danger",
      },
    ],
  },
  PREPARING: {
    buttons: [
      {
        label: "MARK PREPARING",
        nextStatus: "READY",
        variant: "primary",
      },
    ],
  },
  READY: {
    buttons: [
      {
        label: "SEND FOR DELIVERY",
        nextStatus: "OUT FOR DELIVERY",
        variant: "primary",
      },
    ],
  },
  "OUT FOR DELIVERY": {
    buttons: [
      {
        label: "MARK DELIVERED",
        nextStatus: "DELIVERED",
        variant: "primary",
        disabled: true,
      },
    ],
  },
  REJECTED: {
    buttons: [],
  },
};

export const getOrderActions = (status) =>
  Actions[
    String(status ?? "")
      .trim()
      .toUpperCase()
  ]?.buttons ?? [];

export default Actions;
