import {
  AlertTriangle as FiAlertTriangle,
  Cpu as FiCpu,
  WifiOff as FiWifiOff,
  Circle as FaWifi,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard";
import { formatNumber } from "../../utils/attendanceFormat.js";

const DeviceStatusCards = ({ stats }) => {
  const value = (key) => (stats ? formatNumber(stats[key]) : "-");

  return (
    <section
      aria-label="Device summary"
      className="grid grid-cols-2 gap-3 xl:grid-cols-4"
    >
      <StatusCard
        title="Total Devices"
        value={value("total")}
        subtitle={
          stats
            ? `Across ${stats.locations} location${stats.locations === 1 ? "" : "s"}`
            : ""
        }
        icon={<FiCpu size={18} />}
        iconColor="text-brand-700"
        iconBg="bg-blue-500/10"
        subtitleColor="text-brand-700"
      />
      <StatusCard
        title="Online"
        value={value("online")}
        subtitle={stats ? `${stats.percent.online}% of total` : ""}
        icon={<FaWifi size={18} />}
        iconColor="text-primary-600"
        iconBg="bg-primary-500/10"
        subtitleColor="text-primary-600"
      />
      <StatusCard
        title="Offline"
        value={value("offline")}
        subtitle={stats ? `${stats.percent.offline}% of total` : ""}
        icon={<FiWifiOff size={18} />}
        iconColor="text-rose-600"
        iconBg="bg-rose-600/10"
        subtitleColor="text-rose-600"
      />
      <StatusCard
        title="Needs Attention"
        value={value("needsAttention")}
        subtitle={
          stats ? `${stats.offline} offline · ${stats.warning} warning` : ""
        }
        icon={<FiAlertTriangle size={18} />}
        iconColor="text-primary-600"
        iconBg="bg-primary-500/10"
        subtitleColor="text-primary-600"
      />
    </section>
  );
};

export default DeviceStatusCards;
