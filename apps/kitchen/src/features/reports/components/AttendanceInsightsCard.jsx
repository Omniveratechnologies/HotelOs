import {
  Clock as FiClock,
  LogOut as FiLogOut,
  TrendingUp as FiTrendingUp,
  BarChart3 as FiBarChart2,
} from "lucide-react";
const Tile = ({
  icon,
  bg,
  color,
  value,
  label,
  valueClass = "text-brand-900",
}) => (
  <div className="border-surface-200 bg-background-100 flex min-w-[150px] flex-1 items-center gap-3 rounded-lg border p-3">
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${bg} ${color}`}
    >
      {icon}
    </span>
    <div>
      <p className={`text-base font-bold ${valueClass}`}>{value}</p>
      <p className="text-surface-600 text-[11px]">{label}</p>
    </div>
  </div>
);

const AttendanceInsightsCard = ({ insights }) => {
  const change = insights?.vsPreviousDay?.changePercent;
  const changeText =
    change === null || change === undefined
      ? "-"
      : `${change > 0 ? "+" : ""}${change}%`;
  const changeColor =
    change === null || change === undefined
      ? "text-brand-900"
      : change >= 0
        ? "text-primary-600"
        : "text-rose-600";

  return (
    <section
      aria-label="Attendance insights"
      className="border-surface-200 rounded-lg border p-4"
    >
      <h2 className="text-brand-900 mb-3 text-sm font-semibold">
        Attendance Insights
      </h2>
      <div className="flex flex-wrap gap-3">
        <Tile
          icon={<FiClock size={18} />}
          bg="bg-brand-50"
          color="text-brand-700"
          value={insights ? insights.averageCheckIn.label || "-" : "-"}
          label="Average Check In"
        />
        <Tile
          icon={<FiLogOut size={18} />}
          bg="bg-rose-50"
          color="text-rose-600"
          value={insights ? insights.averageCheckOut.label || "-" : "-"}
          label="Average Check Out"
        />
        <Tile
          icon={<FiBarChart2 size={18} />}
          bg="bg-emerald-50"
          color="text-primary-600"
          value={insights ? insights.averageWorkHours.label || "-" : "-"}
          label="Average Work Hours"
        />
        <Tile
          icon={<FiTrendingUp size={18} />}
          bg="bg-purple-50"
          color="text-purple-600"
          value={insights ? changeText : "-"}
          valueClass={changeColor}
          label="vs. Previous Day"
        />
      </div>
    </section>
  );
};

export default AttendanceInsightsCard;
