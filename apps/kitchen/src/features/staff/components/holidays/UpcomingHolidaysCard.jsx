import { ArrowRight as FiArrowRight } from "lucide-react";
import { TypePill } from "./HolidayBadges.jsx";
import { formatDate } from "../../utils/holidayUtils.js";

const UpcomingHolidaysCard = ({ rows, loading, onViewAll }) => (
  <section
    aria-label="Upcoming holidays"
    className="border-surface-200 rounded-lg border p-4"
  >
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-brand-900 text-sm font-semibold">
        Upcoming Holidays ({rows.length})
      </h2>
      <button
        type="button"
        onClick={onViewAll}
        className="text-primary-600 hover:text-primary-600 inline-flex items-center gap-1 text-xs font-medium transition"
      >
        View All <FiArrowRight size={12} />
      </button>
    </div>

    {rows.length === 0 ? (
      <p className="text-surface-600 py-4 text-center text-xs">
        {loading ? "Loading..." : "No upcoming holidays."}
      </p>
    ) : (
      <ul className="divide-y divide-gray-800">
        {rows.map((row) => (
          <li
            key={row._id}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="text-surface-600 w-[84px] shrink-0 text-[11px] leading-tight">
                <p>{formatDate(row.date)}</p>
                <p className="text-surface-600">
                  {row.isToday ? "Today" : row.day}
                </p>
              </div>
              <p className="text-brand-900 truncate text-xs font-semibold">
                {row.name}
              </p>
            </div>
            <TypePill type={row.type} />
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default UpcomingHolidaysCard;
