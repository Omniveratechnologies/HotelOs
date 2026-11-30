import {
  ShoppingBag as FiShoppingBag,
  Clock as FiClock,
  CheckCircle2 as FiCheckCircle,
  Truck as FiTruck,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard";

const DashboardStatus = ({ orders }) => {
  const completedOrders = orders.filter(
    (order) => order.acceptedAt && order.outForDeliveryAt,
  );

  const averagePrepTime =
    completedOrders.length > 0
      ? completedOrders.reduce((total, order) => {
          const start = new Date(order.acceptedAt);
          const end = new Date(order.outForDeliveryAt);

          return total + (end - start);
        }, 0) / completedOrders.length
      : 0;

  const averagePrepMinutes = Math.round(averagePrepTime / (1000 * 60));

  const stats = [
    {
      title: "Total Orders",
      value: orders.length,
      subtitle: `${orders.length} total`,
      icon: <FiShoppingBag size={20} />,
      iconColor: "text-brand-700",
      iconBg: "bg-brand-50",
      subtitleColor: "text-primary-600",
    },
    {
      title: "Preparing",
      value: orders.filter((order) => order.status === "PREPARING").length,
      subtitle: "In progress",
      icon: <FiClock size={20} />,
      iconColor: "text-primary-600",
      iconBg: "bg-primary-50",
      subtitleColor: "text-primary-600",
    },
    {
      title: "Ready",
      value: orders.filter((order) => order.status === "READY").length,
      subtitle: "Ready for pickup",
      icon: <FiCheckCircle size={20} />,
      iconColor: "text-primary-600",
      iconBg: "bg-emerald-50",
      subtitleColor: "text-primary-600",
    },
    {
      title: "Out for Delivery",
      value: orders.filter((order) => order.status === "OUT FOR DELIVERY")
        .length,
      subtitle: "On the way",
      icon: <FiTruck size={20} />,
      iconColor: "text-brand-700",
      iconBg: "bg-brand-50",
      subtitleColor: "text-brand-700",
    },
    {
      title: "Avg. Prep Time",
      value: `${averagePrepMinutes} min`,
      subtitle: "Across completed orders",
      icon: <FiClock size={20} />,
      iconColor: "text-rose-600",
      iconBg: "bg-rose-50",
      subtitleColor: "text-rose-600",
    },
  ];

  return (
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <StatusCard
          key={stat.title}
          icon={stat.icon}
          title={stat.title}
          value={stat.value}
          subtitle={stat.subtitle}
          iconColor={stat.iconColor}
          iconBg={stat.iconBg}
          subtitleColor={stat.subtitleColor}
        />
      ))}
    </div>
  );
};

export default DashboardStatus;
