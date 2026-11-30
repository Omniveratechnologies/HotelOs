import {
  Calendar as FiCalendar,
  Clock as FiClock,
  UserX as FiUserX,
  Users as FiUsers,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";

const ShiftscheduleStatusCards = ({ stats, isToday = true }) => {
  const of = (key) => (stats ? `${stats.percent[key]}% of staff` : "");
  const day = isToday ? "Today" : "That day";

  return (
    <div className="flex flex-wrap gap-3" aria-label="Shift summary">
      <StatusCard
        icon={<FiUsers size={18} />}
        title="Total Shifts"
        value={stats?.totalShifts ?? "-"}
        subtitle="Active shifts"
        iconColor="text-purple-600"
        iconBg="bg-purple-50"
        subtitleColor="text-purple-600"
      />
      <StatusCard
        icon={<FiCalendar size={18} />}
        title={`Assigned ${day}`}
        value={stats?.assignedToday ?? "-"}
        subtitle={of("assigned")}
      />
      <StatusCard
        icon={<FiClock size={18} />}
        title="On Duty Now"
        value={stats?.onDutyNow ?? "-"}
        subtitle={of("onDuty")}
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        icon={<FiUserX size={18} />}
        title="Off Duty"
        value={stats?.offDuty ?? "-"}
        subtitle={of("offDuty")}
        iconColor="text-rose-600"
        iconBg="bg-rose-50"
        subtitleColor="text-rose-600"
      />
    </div>
  );
};

export default ShiftscheduleStatusCards;
