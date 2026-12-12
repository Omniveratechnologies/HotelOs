export type StatusTone = "neutral" | "amber" | "blue" | "green" | "red";

const AMBER_STATUSES = new Set(["PREPARING", "ACKNOWLEDGED", "IN_PROGRESS"]);
const BLUE_STATUSES = new Set(["READY_TO_SERVE"]);
const GREEN_STATUSES = new Set(["SERVED", "COMPLETED"]);
const RED_STATUSES = new Set(["REJECTED", "CANCELLED"]);

export function statusTone(status: string, failed?: boolean): StatusTone {
  if (failed) return "red";
  const normalized = status.toUpperCase();
  if (RED_STATUSES.has(normalized)) return "red";
  if (GREEN_STATUSES.has(normalized)) return "green";
  if (BLUE_STATUSES.has(normalized)) return "blue";
  if (AMBER_STATUSES.has(normalized)) return "amber";
  return "neutral"; // NEW, REQUESTED
}
