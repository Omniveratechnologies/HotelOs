import {
  Calendar as FiCalendar,
  Home as FiHome,
  Sun as FiSun,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";

const HolidayStatusCards = ({ summary }) => {
  const stats = summary?.stats;

  return (
    <div className="flex flex-wrap gap-3" aria-label="Holiday summary">
      <StatusCard
        icon={<FiCalendar size={18} />}
        title="Total Holidays"
        value={stats?.total ?? "-"}
        subtitle={
          summary
            ? summary.isCurrentYear
              ? "This Year"
              : String(summary.year)
            : ""
        }
        iconColor="text-brand-700"
        iconBg="bg-brand-50"
        subtitleColor="text-brand-700"
      />
      <StatusCard
        icon={<FiCalendar size={18} />}
        title="Upcoming Holidays"
        value={stats?.upcoming ?? "-"}
        subtitle="Remaining"
      />
      <StatusCard
        icon={<FiSun size={18} />}
        title="Past Holidays"
        value={stats?.past ?? "-"}
        subtitle="Completed"
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        icon={<FiHome size={18} />}
        title="Custom Holidays"
        value={stats?.custom ?? "-"}
        subtitle="Hotel Specific"
        iconColor="text-purple-600"
        iconBg="bg-purple-50"
        subtitleColor="text-purple-600"
      />
    </div>
  );
};

export default HolidayStatusCards;
