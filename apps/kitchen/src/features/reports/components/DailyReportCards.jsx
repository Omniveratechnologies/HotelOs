import {
  Clock as FiClock,
  LogOut as FiLogOut,
  UserCheck as FiUserCheck,
  UserX as FiUserX,
  Users as FiUsers,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";
import { percentText } from "../utils/dailyreportUtils.js";

const DailyReportCards = ({ kpis }) => {
  const pct = kpis?.percentages;
  const sub = (key) => (pct ? `${percentText(pct[key])} of total` : "");

  return (
    <div className="flex flex-wrap gap-3" aria-label="Attendance summary">
      <StatusCard
        icon={<FiUsers size={18} />}
        title="Total Staff"
        value={kpis?.totalStaff ?? "-"}
        subtitle="Active staff"
        iconColor="text-brand-700"
        iconBg="bg-brand-50"
        subtitleColor="text-brand-700"
      />
      <StatusCard
        icon={<FiUserCheck size={18} />}
        title="Present"
        value={kpis?.present ?? "-"}
        subtitle={sub("present")}
        iconColor="text-primary-600"
        iconBg="bg-emerald-50"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        icon={<FiUserX size={18} />}
        title="Absent"
        value={kpis?.absent ?? "-"}
        subtitle={sub("absent")}
        iconColor="text-rose-600"
        iconBg="bg-rose-50"
        subtitleColor="text-rose-600"
      />
      <StatusCard
        icon={<FiClock size={18} />}
        title="Late"
        value={kpis?.late ?? "-"}
        subtitle={sub("late")}
        iconColor="text-purple-600"
        iconBg="bg-purple-50"
        subtitleColor="text-purple-600"
      />
      <StatusCard
        icon={<FiLogOut size={18} />}
        title="Early Leave"
        value={kpis?.earlyLeave ?? "-"}
        subtitle={sub("earlyLeave")}
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor="text-primary-600"
      />
    </div>
  );
};

export default DailyReportCards;
