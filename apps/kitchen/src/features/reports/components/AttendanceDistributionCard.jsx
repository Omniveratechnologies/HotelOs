import { useMemo } from "react";
import {
  MONTHLY_COLOR,
  MONTHLY_LABEL,
  formatCount,
  percentText,
} from "../utils/monthlyReportUtils.js";

const R = 62;
const C = 2 * Math.PI * R;

const AttendanceDistributionCard = ({ distribution }) => {
  const series = useMemo(
    () => (distribution?.series || []).filter((slice) => slice.count > 0),
    [distribution],
  );
  const sum = useMemo(() => series.reduce((a, s) => a + s.count, 0), [series]);

  const segments = useMemo(() => {
    if (sum <= 0) return [];
    return series.map((slice, idx) => {
      const length = (slice.count / sum) * C;
      const offset = series
        .slice(0, idx)
        .reduce((acc, prev) => acc + (prev.count / sum) * C, 0);
      return {
        ...slice,
        length,
        offset,
      };
    });
  }, [series, sum]);

  return (
    <section
      aria-label="Attendance distribution"
      className="border-surface-200 rounded-lg border p-4"
    >
      <h2 className="text-brand-900 mb-3 text-sm font-semibold">
        Attendance Distribution
      </h2>

      <div className="flex flex-wrap items-center gap-5">
        <svg
          viewBox="0 0 160 160"
          className="h-36 w-36 shrink-0"
          role="img"
          aria-label={`${distribution?.total ?? 0} attendance records this month`}
        >
          <circle
            cx="80"
            cy="80"
            r={R}
            fill="none"
            stroke="#1f1f1f"
            strokeWidth="20"
          />
          {sum > 0 &&
            segments.map((slice) => (
              <circle
                key={slice.status}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={MONTHLY_COLOR[slice.status] || "#9ca3af"}
                strokeWidth="20"
                strokeDasharray={`${Math.max(slice.length - 1, 0)} ${C}`}
                strokeDashoffset={-slice.offset}
                transform="rotate(-90 80 80)"
              />
            ))}
          <text
            x="80"
            y="76"
            textAnchor="middle"
            className="fill-gray-400 text-[9px]"
          >
            Total
          </text>
          <text
            x="80"
            y="94"
            textAnchor="middle"
            className="fill-white text-[20px] font-bold"
          >
            {distribution ? formatCount(distribution.total) : "-"}
          </text>
          <text
            x="80"
            y="108"
            textAnchor="middle"
            className="fill-gray-400 text-[9px]"
          >
            Records
          </text>
        </svg>

        <ul className="min-w-[150px] flex-1 space-y-2 text-xs">
          {(distribution?.series || []).map((slice) => (
            <li
              key={slice.status}
              className="text-surface-600 flex items-center gap-2"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: MONTHLY_COLOR[slice.status] || "#9ca3af",
                }}
              />
              <span className="flex-1">
                {MONTHLY_LABEL[slice.status] || slice.status}
              </span>
              <span className="text-surface-600">
                {formatCount(slice.count)} ({percentText(slice.percent)})
              </span>
            </li>
          ))}
          {!distribution && <li className="text-surface-600">Loading...</li>}
        </ul>
      </div>
    </section>
  );
};

export default AttendanceDistributionCard;
