import {
  Calendar as FiCalendar,
  CheckCircle2 as FiCheckCircle,
  Clock as FiClock,
  Users as FiUsers,
  X as FiXCircle,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";
import {
  formatCount,
  percentText,
  trendText,
} from "../utils/monthlyReportUtils.js";

const days = (metric) => (metric ? formatCount(metric.value) : "-");

const MonthlyReportCards = ({ kpis }) => {
  return (
    <div className="flex flex-wrap gap-3" aria-label="Monthly summary">
      <StatusCard
        icon={<FiUsers size={18} />}
        title="Total Staff"
        value={kpis ? formatCount(kpis.totalStaff) : "-"}
        subtitle="Active staff"
        iconColor="text-brand-700"
        iconBg="bg-brand-50"
        subtitleColor="text-brand-700"
      />
      <StatusCard
        icon={<FiCheckCircle size={18} />}
        title="Average Attendance"
        value={kpis ? percentText(kpis.averageAttendance.value) : "-"}
        subtitle={kpis ? trendText(kpis.averageAttendance) : ""}
        iconColor="text-primary-600"
        iconBg="bg-emerald-50"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        icon={<FiXCircle size={18} />}
        title="Total Absent Days"
        value={days(kpis?.absentDays)}
        subtitle={kpis ? trendText(kpis.absentDays) : ""}
        iconColor="text-rose-600"
        iconBg="bg-rose-50"
        subtitleColor="text-rose-600"
      />
      <StatusCard
        icon={<FiClock size={18} />}
        title="Total Late Days"
        value={days(kpis?.lateDays)}
        subtitle={kpis ? trendText(kpis.lateDays) : ""}
        iconColor="text-purple-600"
        iconBg="bg-purple-50"
        subtitleColor="text-purple-600"
      />
      <StatusCard
        icon={<FiCalendar size={18} />}
        title="Total Leave Days"
        value={days(kpis?.leaveDays)}
        subtitle={kpis ? trendText(kpis.leaveDays) : ""}
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor="text-primary-600"
      />
    </div>
  );
};

export default MonthlyReportCards;
