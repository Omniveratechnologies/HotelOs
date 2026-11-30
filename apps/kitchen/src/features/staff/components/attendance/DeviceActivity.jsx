import { timeAgo } from "../../utils/deviceFormat.js";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const DOT = {
  ONLINE: "bg-primary-500",
  SYNC_OK: "bg-primary-500",
  OFFLINE: "bg-rose-600",
  ALERT: "bg-rose-600",
  SYNC_FAILED: "bg-rose-600",
  WARNING: "bg-primary-500",
  COMMAND: "bg-blue-400",
  CREATED: "bg-blue-400",
  UPDATED: "bg-gray-400",
  REMOVED: "bg-gray-500",
};

const DeviceActivity = ({
  activity = EMPTY_ARRAY,
  loading = false,
  error = "",
}) => (
  <section
    aria-label="Recent device activity"
    className="border-surface-200 bg-background-100 rounded-xl border p-4"
  >
    <h2 className="text-brand-900 mb-3 text-sm font-semibold">
      Recent Device Activity
    </h2>

    {error ? (
      <p role="alert" className="py-6 text-center text-xs text-rose-600">
        {error}
      </p>
    ) : loading && activity.length === 0 ? (
      <p className="text-surface-600 py-6 text-center text-xs">Loading...</p>
    ) : activity.length === 0 ? (
      <p className="text-surface-600 py-6 text-center text-xs">
        No activity yet.
      </p>
    ) : (
      <ul className="space-y-3.5">
        {activity.map((item) => (
          <li key={item._id} className="flex items-start gap-3">
            <span
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[item.type] || "bg-gray-500"}`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-surface-600 truncate text-xs font-medium">
                {item.device?.name || "Removed device"}
              </p>
              <p className="text-surface-600 truncate text-[11px]">
                {item.message}
              </p>
            </div>
            <span className="text-surface-600 shrink-0 text-[10px]">
              {timeAgo(item.at)}
            </span>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default DeviceActivity;
