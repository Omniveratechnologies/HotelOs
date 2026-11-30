import { useState } from "react";
import {
  STATUS_COLOR,
  STATUS_LABEL,
  initialsOf,
} from "../utils/dailyreportUtils.js";

const TONES = {
  PRESENT: "border-green-500/30 bg-primary-500/10 text-primary-600",
  ABSENT: "border-red-500/30 bg-rose-600/10 text-rose-600",
  LATE: "border-yellow-500/30 bg-primary-500/10 text-primary-600",
  EARLY_LEAVE: "border-purple-500/30 bg-purple-500/10 text-purple-600",
  ON_LEAVE: "border-blue-500/30 bg-blue-500/10 text-brand-700",
  HOLIDAY: "border-cyan-500/30 bg-cyan-500/10 text-cyan-400",
};

export const StatusPill = ({ status }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${TONES[status] || "border-surface-200/40 bg-background-100/40 text-surface-600"}`}
  >
    <span
      className="h-1.5 w-1.5 rounded-full"
      style={{ backgroundColor: STATUS_COLOR[status] || "#9ca3af" }}
    />
    {STATUS_LABEL[status] || status}
  </span>
);

export const StaffAvatar = ({ src, name, size = "h-8 w-8" }) => {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || "Staff"}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${size} border-surface-200 shrink-0 rounded-full border object-cover`}
      />
    );
  }
  return (
    <span
      aria-label={name || "Staff"}
      className={`${size} border-surface-200 bg-background-100 text-surface-600 inline-flex shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold`}
    >
      {initialsOf(name)}
    </span>
  );
};
