import {
  Calendar as FiCalendar,
  Check as FiCheck,
  Clock as FiClock,
  Send as FiSend,
  X as FiX,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard";
import { formatNumber } from "../../utils/attendanceFormat.js";

const AttendanceStatusCards = ({ stats }) => {
  const value = (key) => (stats ? formatNumber(stats[key]) : "-");
  const share = (key) => (stats ? `${stats.percent[key]}% of total` : "");

  return (
    <section
      aria-label="Attendance summary"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
    >
      <StatusCard
        title="Total Records"
        value={value("total")}
        subtitle="In selected range"
        icon={<FiCalendar size={18} />}
        iconColor="text-brand-700"
        iconBg="bg-blue-500/10"
        subtitleColor="text-brand-700"
      />
      <StatusCard
        title="Present"
        value={value("present")}
        subtitle={share("present")}
        icon={<FiCheck size={18} />}
        iconColor="text-primary-600"
        iconBg="bg-primary-500/10"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        title="Late"
        value={value("late")}
        subtitle={share("late")}
        icon={<FiClock size={18} />}
        iconColor="text-primary-600"
        iconBg="bg-primary-500/10"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        title="Absent"
        value={value("absent")}
        subtitle={share("absent")}
        icon={<FiX size={18} />}
        iconColor="text-rose-600"
        iconBg="bg-rose-600/10"
        subtitleColor="text-rose-600"
      />
      <StatusCard
        title="On Leave"
        value={value("onLeave")}
        subtitle={share("onLeave")}
        icon={<FiSend size={18} />}
        iconColor="text-purple-600"
        iconBg="bg-purple-500/10"
        subtitleColor="text-purple-600"
      />
    </section>
  );
};

export default AttendanceStatusCards;
