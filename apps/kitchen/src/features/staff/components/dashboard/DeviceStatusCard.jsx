import { Monitor as FiMonitor } from "lucide-react";
import { timeAgo } from "../../../dashboard/utils/dashboardUtils.js";
const DeviceStatusCard = ({ devices, now, onViewAll }) => (
  <section
    aria-label="Device status"
    className="border-surface-200 rounded-lg border p-4"
  >
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-brand-900 text-sm font-semibold">Device Status</h2>
      <button
        type="button"
        onClick={onViewAll}
        className="text-primary-600 hover:text-primary-600 text-[11px] font-medium"
      >
        View All →
      </button>
    </div>

    <ul className="space-y-2.5">
      {(devices || []).map((device) => (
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
          <span
            className={`inline-flex shrink-0 items-center gap-1 ${device.online ? "text-primary-600" : "text-rose-600"}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${device.online ? "bg-primary-500" : "bg-rose-600"}`}
            />
            {device.online ? "Online" : "Offline"}
          </span>
          <span className="text-surface-600 shrink-0 text-right text-[10px] whitespace-nowrap">
            Last seen: {timeAgo(device.lastSeenAt, now)}
          </span>
        </li>
      ))}
      {devices && !devices.length && (
        <li className="text-surface-600 py-3 text-center text-xs">
          No devices yet.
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

export default DeviceStatusCard;
