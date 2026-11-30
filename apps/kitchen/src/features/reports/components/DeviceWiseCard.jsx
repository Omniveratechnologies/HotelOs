import { Monitor as FiMonitor } from "lucide-react";
import { useState } from "react";
const DeviceWiseCard = ({ devices }) => {
  const [all, setAll] = useState(false);
  const shown = (devices || []).slice(0, all ? 10 : 5);

  return (
    <section
      aria-label="Device wise records"
      className="border-surface-200 rounded-lg border p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-brand-900 text-sm font-semibold">
          Device Wise Records
        </h2>
        {(devices || []).length > 5 && (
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
            className="flex items-center gap-2 text-[11px]"
          >
            <FiMonitor size={13} className="text-surface-600 shrink-0" />
            <span
              className="text-surface-600 min-w-0 flex-1 truncate"
              title={device.name}
            >
              {device.name}
            </span>
            <span className="text-surface-600 shrink-0">
              {device.records} records
            </span>
            <span
              className={`w-16 shrink-0 text-right font-medium ${device.onlinePercent === null ? "text-surface-600" : device.onlinePercent >= 95 ? "text-primary-600" : "text-primary-600"}`}
            >
              {device.onlinePercent === null ||
              device.onlinePercent === undefined
                ? "-"
                : `${Math.round(device.onlinePercent)}% online`}
            </span>
          </li>
        ))}
        {devices && !devices.length && (
          <li className="text-surface-600 py-3 text-center text-xs">
            No device records for this date.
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

export default DeviceWiseCard;
