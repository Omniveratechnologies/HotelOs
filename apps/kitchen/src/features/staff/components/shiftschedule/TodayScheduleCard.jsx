import { useMemo } from "react";

import Table from "@/components/ui/Table.jsx";
import {
  formatLong,
  scheduleColumns,
} from "../../utils/shiftscheduleUtils.jsx";

const TodayScheduleCard = ({
  date,
  isToday = true,
  rows,
  total,
  loading,
  onViewAll,
  onView,
}) => {
  const columns = useMemo(() => scheduleColumns({ onView }), [onView]);

  return (
    <section
      aria-label="Today's schedule"
      className="border-surface-200 rounded-lg border"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-brand-900 text-sm font-semibold">
          {isToday ? "Today's Schedule" : "Schedule"}
          {date ? ` (${formatLong(date)})` : ""}
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-primary-600 hover:text-primary-600 text-xs font-medium transition"
        >
          View All →
        </button>
      </div>
      <div
        className={
          loading ? "opacity-60 transition-opacity" : "transition-opacity"
        }
      >
        <Table
          columns={columns}
          data={rows}
          minWidthClass="min-w-[760px]"
          emptyMessage={
            loading
              ? "Loading schedule..."
              : "Nobody is scheduled for this day."
          }
        />
      </div>
      {total > rows.length && (
        <p className="text-surface-600 px-4 pb-3 text-[11px]">
          Showing {rows.length} of {total}
        </p>
      )}
    </section>
  );
};

export default TodayScheduleCard;
