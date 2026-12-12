const VARIANTS = {
  active: "bg-emerald-50 text-emerald-700",
  deactivated: "bg-rose-50 text-rose-700",
  expiring_soon: "bg-amber-50 text-amber-700",
  expired: "bg-rose-50 text-rose-700",
  open: "bg-rose-50 text-rose-700",
  in_progress: "bg-amber-50 text-amber-700",
  resolved: "bg-emerald-50 text-emerald-700",
  high: "bg-rose-50 text-rose-700",
  medium: "bg-amber-50 text-amber-700",
  low: "bg-brand-950/5 text-brand-700/70",
  neutral: "bg-brand-950/5 text-brand-700/70",
  under_review: "bg-amber-50 text-amber-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-700",
};

const LABELS = {
  active: "Active",
  deactivated: "Deactivated",
  expiring_soon: "Expiring soon",
  expired: "Expired",
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  high: "High",
  medium: "Medium",
  low: "Low",
  under_review: "Under review",
  completed: "Completed",
  cancelled: "Cancelled",
};

/**
 * @param {Object} props
 * @param {string} props.status
 * @param {React.ReactNode} [props.children]
 * @returns {React.ReactElement}
 */
export default function Badge({ status, children = undefined }) {
  // Normalize to lowercase so uppercase statuses (e.g. REQUESTED, IN_PROGRESS,
  // CANCELLED) match the lowercase VARIANTS/LABELS keys instead of falling
  // back to neutral and rendering a raw uppercase label.
  const statusKey = String(status || "").toLowerCase();
  const variant = VARIANTS[statusKey] || VARIANTS.neutral;
  const label = children ?? LABELS[statusKey] ?? status;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${variant}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}
