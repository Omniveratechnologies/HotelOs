export const ShiftDot = ({ color, className = "h-2.5 w-2.5" }) => (
  <span
    className={`inline-block shrink-0 rounded-full ${className}`}
    style={{ backgroundColor: color || "#3B82F6" }}
  />
);

export const ShiftPill = ({ shift, className = "" }) => {
  const color = shift?.color || "#3B82F6";
  return (
    <span
      className={`inline-block rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${className}`}
      style={{
        color,
        backgroundColor: `${color}1A`,
        borderColor: `${color}4D`,
      }}
    >
      {shift?.name ?? "-"}
    </span>
  );
};

const TONES = {
  ON_DUTY: "bg-primary-500/10 text-primary-600 border-green-500/30",
  SCHEDULED: "bg-blue-500/10 text-brand-700 border-blue-500/30",
  COMPLETED: "bg-background-100/40 text-surface-600 border-surface-200/40",
  MISSED: "bg-primary-500/10 text-primary-600 border-yellow-500/30",
  ABSENT: "bg-rose-600/10 text-rose-600 border-red-500/30",
  ACTIVE: "bg-primary-500/10 text-primary-600 border-green-500/30",
  INACTIVE: "bg-background-100/40 text-surface-600 border-surface-200/40",
};
const LABELS = {
  ON_DUTY: "On Duty",
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  MISSED: "Missed",
  ABSENT: "Absent",
  ACTIVE: "Active",
  INACTIVE: "Inactive",
};

export const StatusPill = ({ status }) => (
  <span
    className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${TONES[status] || TONES.INACTIVE}`}
  >
    {LABELS[status] || status}
  </span>
);
