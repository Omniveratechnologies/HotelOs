import Avatar from "@/components/ui/Avatar.jsx";
import MonthCalendar from "./MonthCalendar.jsx";
import { ShiftPill, StatusPill } from "./ShiftBadges.jsx";
import { api, formatLong, query } from "../../utils/shiftscheduleUtils.jsx";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const ShiftCalendarTab = ({
  calendar,
  month,
  onMonthChange,
  loading,
  selectedDate,
  onSelectDate,
  refreshKey,
  onViewAll,
  onView,
}) => {
  const { data: day = { rows: [], total: 0 }, loading: dayLoading } =
    useAsyncData(
      async (signal) => {
        const res = await api(
          `/schedule?${query({ date: selectedDate, limit: 8 })}`,
          { signal },
        );
        return { rows: res.data, total: res.pagination.total };
      },
      [selectedDate, refreshKey],
    );

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section
        aria-label="Shift calendar"
        className="border-surface-200 rounded-lg border p-4"
      >
        <MonthCalendar
          large
          calendar={calendar}
          month={month}
          onMonthChange={onMonthChange}
          onSelectDate={onSelectDate}
          selectedDate={selectedDate}
          loading={loading}
        />
      </section>

      <section
        aria-label="Selected day"
        className="border-surface-200 rounded-lg border p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-brand-900 text-sm font-semibold">
            {formatLong(selectedDate)}
          </h2>
          <button
            type="button"
            onClick={onViewAll}
            className="text-primary-600 hover:text-primary-600 text-xs font-medium transition"
          >
            View All →
          </button>
        </div>
        <p className="text-surface-600 mb-3 text-[11px]">
          {day.total} scheduled
        </p>
        <ul className={`space-y-2 ${dayLoading ? "opacity-60" : ""}`}>
          {day.rows.map((row) => (
            <li key={row.staff._id}>
              <button
                type="button"
                onClick={() => onView(row)}
                className="border-surface-200 flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition hover:bg-white"
              >
                <Avatar
                  src={row.staff.photoUrl}
                  name={row.staff.name}
                  size={30}
                />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="text-brand-900 block truncate text-xs font-semibold">
                    {row.staff.name}
                  </span>
                  <span className="text-surface-600 block truncate text-[10px]">
                    {row.department?.name ?? "-"}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <ShiftPill shift={row.shift} />
                  <StatusPill status={row.status} />
                </span>
              </button>
            </li>
          ))}
          {day.rows.length === 0 && (
            <li className="text-surface-600 py-6 text-center text-xs">
              {dayLoading ? "Loading..." : "Nobody is scheduled for this day."}
            </li>
          )}
        </ul>
      </section>
    </div>
  );
};

export default ShiftCalendarTab;
