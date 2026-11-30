import { useMemo } from "react";

const RADIUS = 52;
const STROKE = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ShiftDistributionCard = ({
  distribution,
  title = "Shift Distribution Today",
}) => {
  const total = distribution?.total || 0;
  const items = useMemo(
    () => (distribution?.items || []).filter((item) => item.count > 0),
    [distribution],
  );

  const segments = useMemo(() => {
    if (total <= 0) return [];
    return items.map((item, idx) => {
      const length = (item.count / total) * CIRCUMFERENCE;
      const offset = items
        .slice(0, idx)
        .reduce((acc, prev) => acc + (prev.count / total) * CIRCUMFERENCE, 0);
      return {
        ...item,
        length,
        offset,
      };
    });
  }, [items, total]);

  return (
    <section
      aria-label="Shift distribution"
      className="border-surface-200 rounded-lg border p-4"
    >
      <h2 className="text-brand-900 mb-3 text-sm font-semibold">{title}</h2>

      <div className="flex items-center gap-4">
        <div className="relative h-36 w-36 shrink-0">
          <svg
            viewBox="0 0 140 140"
            role="img"
            aria-label="Staff per shift"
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
              segments.map((item) => (
                <circle
                  key={item.shiftId}
                  cx="70"
                  cy="70"
                  r={RADIUS}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={STROKE}
                  strokeDasharray={`${Math.max(item.length - 1.5, 0)} ${CIRCUMFERENCE - Math.max(item.length - 1.5, 0)}`}
                  strokeDashoffset={-item.offset}
                />
              ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-brand-900 text-2xl font-bold">
              {distribution ? total : "-"}
            </span>
            <span className="text-surface-600 text-[10px]">Total Staff</span>
          </div>
        </div>

        <ul className="min-w-0 flex-1 space-y-2 text-xs">
          {(distribution?.items || []).map((item) => (
            <li
              key={item.shiftId}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-surface-600 flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="text-surface-600 shrink-0">
                {item.count} ({item.percent}%)
              </span>
            </li>
          ))}
          {!distribution && <li className="text-surface-600">Loading...</li>}
        </ul>
      </div>
    </section>
  );
};

export default ShiftDistributionCard;
