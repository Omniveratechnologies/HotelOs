/**
 * Order status → action configuration for the kitchen dashboard/display.
 *
 * Every action requires a reason and goes through a confirmation dialog that
 * shows the full order details before the mutation is executed.
 */
const Actions = {
  NEW: {
    buttons: [
      {
        label: "Accept order",
        nextStatus: "PREPARING",
        variant: "primary",
        confirmTitle: "Accept this order?",
        confirmMessage:
          "The order will move to PREPARING and the kitchen will start it.",
      },
      {
        label: "Reject order",
        nextStatus: "REJECTED",
        variant: "danger",
        confirmTitle: "Reject this order?",
        confirmMessage:
          "The order will be marked REJECTED. A reason is required.",
      },
      {
        label: "Cancel order",
        nextStatus: "CANCELLED",
        variant: "dangerGhost",
        confirmTitle: "Cancel this order?",
        confirmMessage:
          "Use this when the customer cancels. A reason is required.",
      },
    ],
  },
  PREPARING: {
    buttons: [
      {
        label: "Mark ready",
        nextStatus: "READY",
        variant: "primary",
        confirmTitle: "Mark this order ready?",
        confirmMessage: "The order will move to READY for pickup/delivery.",
      },
      {
        label: "Cancel order",
        nextStatus: "CANCELLED",
        variant: "dangerGhost",
        confirmTitle: "Cancel this order?",
        confirmMessage:
          "Use this when the customer cancels. A reason is required.",
      },
    ],
  },
  READY: {
    buttons: [
      {
        label: "Send for delivery",
        nextStatus: "OUT FOR DELIVERY",
        variant: "primary",
        confirmTitle: "Send this order for delivery?",
        confirmMessage: "The order will move to OUT FOR DELIVERY.",
      },
      {
        label: "Cancel order",
        nextStatus: "CANCELLED",
        variant: "dangerGhost",
        confirmTitle: "Cancel this order?",
        confirmMessage:
          "Use this when the customer cancels. A reason is required.",
      },
    ],
  },
  "OUT FOR DELIVERY": {
    buttons: [
      {
        label: "Mark delivered",
        nextStatus: "DELIVERED",
        variant: "primary",
        confirmTitle: "Mark this order delivered?",
        confirmMessage: "This completes the order. A reason is required.",
      },
      {
        label: "Cancel order",
        nextStatus: "CANCELLED",
        variant: "dangerGhost",
        confirmTitle: "Cancel this order?",
        confirmMessage:
          "Use this when the customer cancels. A reason is required.",
      },
    ],
  },
  DELIVERED: { buttons: [] },
  REJECTED: { buttons: [] },
  CANCELLED: { buttons: [] },
};

export const getOrderActions = (status) =>
  Actions[
    String(status ?? "")
      .trim()
      .toUpperCase()
  ]?.buttons ?? [];

export const isTerminalStatus = (status) =>
  ["DELIVERED", "REJECTED", "CANCELLED"].includes(
    String(status ?? "")
      .trim()
      .toUpperCase(),
  );

export default Actions;
