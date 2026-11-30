import {
  Check as FiCheck,
  Clock as FiClock,
  Users as FiUsers,
  X as FiX,
  Briefcase as FiBriefcase,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";
import { formatNumber } from "../../../dashboard/utils/dashboardUtils.js";

const percent = (card) =>
  card ? `${Number(card.percent).toFixed(0)}% of total` : "";

const headcountText = (card) => {
  if (!card || card.change === null || card.change === undefined)
    return "Active staff";
  const arrow = card.trend === "UP" ? "↑" : card.trend === "DOWN" ? "↓" : "→";
  return `${arrow} ${Math.abs(card.change)}% from last month`;
};
const DashboardCards = ({ kpis }) => (
  <div className="flex flex-wrap gap-3" aria-label="Today's summary">
    <StatusCard
      icon={<FiUsers size={18} />}
      title="Total Staff"
      value={kpis ? formatNumber(kpis.totalStaff.value) : "-"}
      subtitle={kpis ? headcountText(kpis.totalStaff) : ""}
      iconColor="text-brand-700"
      iconBg="bg-brand-50"
      subtitleColor="text-brand-700"
    />
    <StatusCard
      icon={<FiCheck size={18} />}
      title="Present Today"
      value={kpis ? formatNumber(kpis.present.value) : "-"}
      subtitle={percent(kpis?.present)}
      iconColor="text-primary-600"
      iconBg="bg-emerald-50"
      subtitleColor="text-primary-600"
    />
    <StatusCard
      icon={<FiClock size={18} />}
      title="Late Today"
      value={kpis ? formatNumber(kpis.late.value) : "-"}
      subtitle={percent(kpis?.late)}
      iconColor="text-orange-400"
      iconBg="bg-orange-950"
      subtitleColor="text-orange-400"
    />
    <StatusCard
      icon={<FiX size={18} />}
      title="Absent Today"
      value={kpis ? formatNumber(kpis.absent.value) : "-"}
      subtitle={percent(kpis?.absent)}
      iconColor="text-rose-600"
      iconBg="bg-rose-50"
      subtitleColor="text-rose-600"
    />
    <StatusCard
      icon={<FiBriefcase size={18} />}
      title="On Leave"
      value={kpis ? formatNumber(kpis.onLeave.value) : "-"}
      subtitle={percent(kpis?.onLeave)}
      iconColor="text-purple-600"
      iconBg="bg-purple-50"
      subtitleColor="text-purple-600"
    />
  </div>
);

export default DashboardCards;
