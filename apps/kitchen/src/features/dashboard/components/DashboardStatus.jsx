import {
  ShoppingBag,
  Clock3,
  CheckCircle2,
  Truck,
  CircleCheck,
  XCircle,
  Ban,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";

const DUE_AFTER_MINUTES = 30;

function isDue(order) {
  if (!order?.createdAt) return false;
  return (
    (Date.now() - new Date(order.createdAt).getTime()) / 60000 >=
    DUE_AFTER_MINUTES
  );
}

const DashboardStatus = ({ orders = [] }) => {
  const count = (status) =>
    orders.filter((order) => order.status === status).length;

  const dueCount = orders.filter(
    (order) =>
      ["NEW", "PREPARING", "READY", "OUT FOR DELIVERY"].includes(
        order.status,
      ) && isDue(order),
  ).length;

  const stats = [
    {
      title: "New",
      value: count("NEW"),
      subtitle: "Waiting to accept",
      icon: <ShoppingBag size={20} />,
      iconBg: "bg-brand-50",
      subtitleColor: "text-primary-600",
    },
    {
      title: "Preparing",
      value: count("PREPARING"),
      subtitle: "In progress",
      icon: <Clock3 size={20} />,
      iconBg: "bg-primary-50",
      subtitleColor: "text-primary-600",
    },
    {
      title: "Ready",
      value: count("READY"),
      subtitle: "Ready for pickup",
      icon: <CheckCircle2 size={20} />,
      iconBg: "bg-emerald-50",
      subtitleColor: "text-primary-600",
    },
    {
      title: "Out for Delivery",
      value: count("OUT FOR DELIVERY"),
      subtitle: "On the way",
      icon: <Truck size={20} />,
      iconBg: "bg-brand-50",
      subtitleColor: "text-brand-700",
    },
    {
      title: "Due / Late",
      value: dueCount,
      subtitle: `Over ${DUE_AFTER_MINUTES} min`,
      icon: <Clock3 size={20} />,
      iconBg: "bg-rose-50",
      subtitleColor: "text-rose-600",
    },
    {
      title: "Completed",
      value: count("DELIVERED"),
      subtitle: "Delivered",
      icon: <CircleCheck size={20} />,
      iconBg: "bg-emerald-50",
      subtitleColor: "text-primary-600",
    },
    {
      title: "Rejected",
      value: count("REJECTED"),
      subtitle: "History",
      icon: <XCircle size={20} />,
      iconBg: "bg-rose-50",
      subtitleColor: "text-rose-600",
    },
    {
      title: "Cancelled",
      value: count("CANCELLED"),
      subtitle: "History",
      icon: <Ban size={20} />,
      iconBg: "bg-rose-50",
      subtitleColor: "text-rose-600",
    },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
      {stats.map((stat) => (
        <StatusCard
          key={stat.title}
          icon={stat.icon}
          title={stat.title}
          value={stat.value}
          subtitle={stat.subtitle}
          iconBg={stat.iconBg}
          subtitleColor={stat.subtitleColor}
        />
      ))}
    </div>
  );
};

export default DashboardStatus;
