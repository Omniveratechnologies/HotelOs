import { useMemo } from "react";
import { STATUS_COLORS } from "../../utils/deviceFormat.js";
import { formatNumber } from "../../utils/attendanceFormat.js";

const RADIUS = 52;
const STROKE = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SERIES = [
  { key: "online", label: "Online", color: STATUS_COLORS.ONLINE },
  { key: "offline", label: "Offline", color: STATUS_COLORS.OFFLINE },
  { key: "warning", label: "Warning", color: STATUS_COLORS.WARNING },
];

const DeviceStatusDonut = ({ stats }) => {
  const total = stats?.total || 0;

  const segments = useMemo(() => {
    if (total <= 0) return [];
    return SERIES.map((item, idx) => {
      const count = stats?.[item.key] || 0;
      const length = (count / total) * CIRCUMFERENCE;
      const offset = SERIES.slice(0, idx).reduce(
        (acc, prev) => acc + ((stats?.[prev.key] || 0) / total) * CIRCUMFERENCE,
        0,
      );
      return {
        ...item,
        length,
        offset,
      };
    });
  }, [stats, total]);

  return (
    <section
      aria-label="Device status"
      className="border-surface-200 bg-background-100 rounded-xl border p-4"
    >
      <h2 className="text-brand-900 mb-3 text-sm font-semibold">
        Device Status
      </h2>

      <div className="flex items-center gap-4">
        <div className="relative h-36 w-36 shrink-0">
          <svg
            viewBox="0 0 140 140"
            role="img"
            aria-label="Share of online, offline and warning devices"
            className="h-full w-full -rotate-90"
          >
            <circle
              cx="70"
              cy="70"
              r={RADIUS}
              fill="none"
              stroke="#1f1f1f"
              strokeWidth={STROKE}
            />
            {total > 0 &&
              segments.map((item) =>
                item.length > 0 ? (
                  <circle
                    key={item.key}
                    cx="70"
                    cy="70"
                    r={RADIUS}
                    fill="none"
                    stroke={item.color}
                    strokeWidth={STROKE}
                    strokeDasharray={`${item.length} ${CIRCUMFERENCE - item.length}`}
                    strokeDashoffset={-item.offset}
                  />
                ) : null,
              )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-brand-900 text-xl font-bold">
              {stats ? formatNumber(total) : "-"}
            </span>
            <span className="text-surface-600 text-[10px]">Total Devices</span>
          </div>
        </div>

        <ul className="min-w-0 flex-1 space-y-2 text-xs">
          {SERIES.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-surface-600 flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </span>
              <span className="text-surface-600">
                {stats
                  ? `${stats[item.key]} (${stats.percent[item.key]}%)`
                  : "-"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default DeviceStatusDonut;
