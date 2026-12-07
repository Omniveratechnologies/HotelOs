export const ONBOARDING_ORDER_PREFIX = "onb";

export const ONBOARDING_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
};

export const ONBOARDING_REASON = {
  PENDING: "pending_confirmation",
  FAILED: "payment_failed",
  CANCELLED: "cancelled_by_customer",
  EXPIRED: "session_expired",
};

export const ONBOARDING_SESSION_HOURS = 24;
export const MAX_PROPERTIES = 5;
export const MAX_PLANS_PER_PROPERTY = 2;

export const GATEWAY_FAILURE_STATUSES = [
  "FAILED",
  "ABANDONED",
  "CANCELLED",
  "USER_DROPPED",
  "VOID",
];
export const GATEWAY_CANCEL_STATUSES = ["CANCELLED", "USER_DROPPED", "VOID"];
