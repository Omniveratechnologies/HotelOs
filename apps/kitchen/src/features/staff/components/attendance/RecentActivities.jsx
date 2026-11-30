import Avatar from "@/components/ui/Avatar";
import { formatDate, formatTime } from "../../utils/attendanceFormat.js";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const ACTIONS = {
  CHECKED_IN: "checked in",
  CHECKED_IN_LATE: "checked in (Late)",
  CHECKED_OUT: "checked out",
  MARKED_ABSENT: "marked absent",
  ON_LEAVE: "is on leave",
  HOLIDAY: "is on holiday",
};

const RecentActivities = ({
  activities = EMPTY_ARRAY,
  loading = false,
  error = "",
  onViewAll,
}) => (
  <section
    aria-label="Recent attendance activities"
    className="border-surface-200 bg-background-100 rounded-xl border p-4"
  >
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-brand-900 text-sm font-semibold">
        Recent Attendance Activities
      </h2>
      {onViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className="text-primary-600 hover:text-primary-600 text-xs font-medium"
        >
          View All &rarr;
        </button>
      )}
    </div>

    {error ? (
      <p role="alert" className="py-6 text-center text-xs text-rose-600">
        {error}
      </p>
    ) : loading && activities.length === 0 ? (
      <p className="text-surface-600 py-6 text-center text-xs">Loading...</p>
    ) : activities.length === 0 ? (
      <p className="text-surface-600 py-6 text-center text-xs">
        No activity yet.
      </p>
    ) : (
      <ul className="space-y-4">
        {activities.map((activity) => (
          <li
            key={`${activity._id}-${activity.at}`}
            className="flex items-start gap-3"
          >
            <Avatar
              src={activity.staff.photoUrl}
              name={activity.staff.name}
              size={32}
            />

            <div className="min-w-0 flex-1">
              <p className="text-surface-600 text-xs">
                <span className="font-medium">{activity.staff.name}</span>{" "}
                {ACTIONS[activity.action] || activity.action}
              </p>
              <p className="text-surface-600 truncate text-[11px]">
                {[activity.department?.name, activity.designation?.name]
                  .filter(Boolean)
                  .join(" · ") || "-"}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-surface-600 text-xs">
                {formatTime(activity.at)}
              </p>
              <p className="text-surface-600 text-[10px]">
                {formatDate(activity.date)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default RecentActivities;
