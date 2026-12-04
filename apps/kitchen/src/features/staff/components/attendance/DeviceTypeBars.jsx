import { TYPE_OPTIONS } from "../../utils/deviceFormat.js";

const DeviceTypeBars = ({ stats }) => (
  <section
    aria-label="Device types"
    className="border-surface-200 bg-background-100 rounded-xl border p-4"
  >
    <h2 className="text-brand-900 mb-3 text-sm font-semibold">Device Types</h2>

    <ul className="space-y-3">
      {TYPE_OPTIONS.map((type) => {
        const count = stats?.types?.[type.value] ?? 0;
        const share = stats?.total
          ? Math.round((count / stats.total) * 100)
          : 0;

        return (
          <li key={type.value}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-surface-600">{type.label}</span>
              <span className="text-surface-600">
                {stats ? `${count} (${share}%)` : "-"}
              </span>
            </div>
            <div className="bg-background-100 h-2 overflow-hidden rounded-full">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{ width: `${share}%`, backgroundColor: type.color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);

export default DeviceTypeBars;
