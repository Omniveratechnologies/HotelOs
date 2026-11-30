import {
  Calendar as FiCalendar,
  Check as FiCheck,
  Clock as FiClock,
  X as FiX,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";

const LeaveManagementStatusCards = ({ stats, isThisMonth = true }) => {
  const percent = (key) =>
    stats?.percent ? `${stats.percent[key] ?? 0}% of total` : "";

  return (
    <div className="flex flex-wrap gap-3">
      <StatusCard
        icon={<FiCalendar size={18} />}
        title="Total Leave Requests"
        value={stats?.total ?? "-"}
        subtitle={isThisMonth ? "This Month" : "Selected period"}
      />
      <StatusCard
        icon={<FiCheck size={18} />}
        title="Approved"
        value={stats?.approved ?? "-"}
        subtitle={percent("approved")}
        iconColor="text-brand-700"
        iconBg="bg-brand-50"
        subtitleColor="text-brand-700"
      />
      <StatusCard
        icon={<FiClock size={18} />}
        title="Pending"
        value={stats?.pending ?? "-"}
        subtitle={percent("pending")}
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        icon={<FiX size={18} />}
        title="Rejected"
        value={stats?.rejected ?? "-"}
        subtitle={percent("rejected")}
        iconColor="text-rose-600"
        iconBg="bg-rose-50"
        subtitleColor="text-rose-600"
      />
    </div>
  );
};

export default LeaveManagementStatusCards;
