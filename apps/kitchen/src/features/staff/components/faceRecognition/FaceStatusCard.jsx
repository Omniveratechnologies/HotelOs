import {
  AlertCircle as FiAlertCircle,
  Briefcase as FiBriefcase,
  UserCheck as FiUserCheck,
  Users as FiUsers,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";

const FaceStatusCards = ({ summary }) => (
  <div className="flex flex-wrap gap-3" aria-label="Face registration summary">
    <StatusCard
      icon={<FiBriefcase size={18} />}
      title="Total Staff"
      value={summary?.total ?? "-"}
      subtitle="Registered in system"
      iconColor="text-brand-700"
      iconBg="bg-brand-50"
      subtitleColor="text-surface-600"
    />
    <StatusCard
      icon={<FiUserCheck size={18} />}
      title="Faces Registered"
      value={summary?.registered ?? "-"}
      subtitle={summary ? `${summary.percent.registered}% of staff` : ""}
      iconColor="text-primary-600"
      iconBg="bg-emerald-50"
      subtitleColor="text-primary-600"
    />
    <StatusCard
      icon={<FiAlertCircle size={18} />}
      title="Not Registered"
      value={summary?.notRegistered ?? "-"}
      subtitle={summary ? `${summary.percent.notRegistered}% of staff` : ""}
      iconColor="text-orange-400"
      iconBg="bg-orange-950"
      subtitleColor="text-orange-400"
    />
    <StatusCard
      icon={<FiUsers size={18} />}
      title="Today's Registrations"
      value={summary?.todayRegistrations ?? "-"}
      subtitle="New faces added"
      iconColor="text-purple-600"
      iconBg="bg-purple-50"
      subtitleColor="text-purple-600"
    />
  </div>
);

export default FaceStatusCards;
