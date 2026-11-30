import { Monitor as FiMonitor } from "lucide-react";
import { useState } from "react";
import { formatCount, percentText } from "../utils/monthlyReportUtils.js";

const tone = (percent) =>
  percent === null || percent === undefined
    ? "#4b5563"
    : percent >= 95
      ? "#22c55e"
      : percent >= 85
        ? "#f59e0b"
        : "#ef4444";
const MonthlyDeviceCard = ({ devices }) => {
  const [all, setAll] = useState(false);
  const list = devices || [];
  const shown = all ? list : list.slice(0, 5);

  return (
    <section
      aria-label="Device wise attendance"
      className="border-surface-200 rounded-lg border p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-brand-900 text-sm font-semibold">
          Device Wise Attendance
        </h2>
        {list.length > 5 && (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="text-primary-600 hover:text-primary-600 text-[11px] font-medium"
          >
            {all ? "Show less" : "View All →"}
          </button>
        )}
      </div>

      <ul className="space-y-2.5">
        {shown.map((device) => (
          <li
            key={device._id || device.name}
            className="text-surface-600 flex items-center gap-2 text-[11px]"
            title={`${formatCount(device.checkIns)} check-ins`}
          >
            <FiMonitor size={13} className="text-surface-600 shrink-0" />
            <span className="w-28 shrink-0 truncate" title={device.name}>
              {device.name}
            </span>
            <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${device.onTimePercent ?? 0}%`,
                  backgroundColor: tone(device.onTimePercent),
                }}
              />
            </div>
            <span className="text-surface-600 w-11 shrink-0 text-right font-medium">
              {percentText(device.onTimePercent)}
            </span>
          </li>
        ))}
        {devices && !devices.length && (
          <li className="text-surface-600 py-3 text-center text-xs">
            No device check-ins this month.
          </li>
        )}
        {!devices && (
          <li className="text-surface-600 py-3 text-center text-xs">
            Loading...
          </li>
        )}
      </ul>
    </section>
  );
};

export default MonthlyDeviceCard;
