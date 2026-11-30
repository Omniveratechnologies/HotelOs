import { StatusChip } from "@hotelos/ui/components";

/** Kitchen status strings mapped onto the shared StatusChip variants. */
const STATUS_MAP = {
  NEW: { variant: "info", label: "New" },
  PREPARING: { variant: "pending", label: "Preparing" },
  READY: { variant: "confirmed", label: "Ready" },
  "OUT FOR DELIVERY": { variant: "info", label: "Out for Delivery" },
  DELIVERED: { variant: "successful", label: "Delivered" },
  REJECTED: { variant: "rejected", label: "Rejected" },
  CANCELLED: { variant: "cancelled", label: "Cancelled" },

  PARTIALLY_RECEIVED: { variant: "partial", label: "Partially Received" },
  DRAFT: { variant: "draft", label: "Draft" },
  RECEIVED: { variant: "posted", label: "Received" },
  CONFIRMED: { variant: "confirmed", label: "Confirmed" },
  "OUT OF STOCK": { variant: "expired", label: "Out of Stock" },
  "LOW STOCK": { variant: "overdue", label: "Low Stock" },
  "IN STOCK": { variant: "active", label: "In Stock" },

  ACTIVE: { variant: "active", label: "Active" },
  INACTIVE: { variant: "cancelled", label: "Inactive" },
  REGISTERED: { variant: "active", label: "Registered" },
  NOT_REGISTERED: { variant: "cancelled", label: "Not Registered" },
  PRESENT: { variant: "active", label: "Present" },
  LATE: { variant: "overdue", label: "Late" },
  ABSENT: { variant: "cancelled", label: "Absent" },
  ON_LEAVE: { variant: "neutral", label: "On Leave" },
  HOLIDAY: { variant: "info", label: "Holiday" },

  PENDING: { variant: "pending", label: "Pending" },
  PAID: { variant: "paid", label: "Paid" },
  FAILED: { variant: "failed", label: "Failed" },
  REFUNDED: { variant: "refunded", label: "Refunded" },
};

/**
 * @param {{ status?: string, label?: string, variant?: string, dot?: boolean, className?: string }} props
 */
function KitchenStatusChip({ status, label, variant, dot = true, className }) {
  const key = String(status ?? "")
    .trim()
    .toUpperCase();
  const mapped = STATUS_MAP[key];
  const resolvedVariant = variant || mapped?.variant || "neutral";

  return (
    <StatusChip variant={resolvedVariant} dot={dot} className={className}>
      {label ?? mapped?.label ?? status ?? "Unknown"}
    </StatusChip>
  );
}

export default KitchenStatusChip;
