import { cn } from "@hotelos/utils";

/**
 * Light-theme progress bar with an optional visible label and percentage.
 *
 * @param {Object} props - Component properties.
 * @param {number} props.value - Current value.
 * @param {number} [props.max=100] - Maximum value.
 * @param {string} [props.label] - Accessible and visible label.
 * @param {string} [props.className] - Extra classes for the container.
 * @returns {React.ReactElement}
 */
export function ProgressBar({ value, max = 100, label, className = "" }) {
  const safeMax = Number(max) > 0 ? Number(max) : 100;
  const current = Math.min(Math.max(Number(value) || 0, 0), safeMax);
  const percent = Math.round((current / safeMax) * 100);

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-brand-900 text-sm font-medium">{label}</span>
          <span className="text-surface-600 text-xs font-semibold tabular-nums">
            {percent}%
          </span>
        </div>
      )}

      <div
        role="progressbar"
        aria-label={label || "Progress"}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={current}
        aria-valuetext={`${percent}%`}
        className="bg-background-200 h-2.5 w-full overflow-hidden rounded-full"
      >
        <div
          className="bg-primary-500 h-full rounded-full transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;
