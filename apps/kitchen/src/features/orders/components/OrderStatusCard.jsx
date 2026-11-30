import {
  ShoppingBag as FiShoppingBag,
  Clock as FiClock,
  CheckCircle2 as FiCheckCircle,
  X as FiXCircle,
  IndianRupee as RiMoneyRupeeCircleFill,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const OrderStatusCards = ({ orders = EMPTY_ARRAY }) => {
  const totalRevenue = orders.reduce((total, order) => {
    return total + Number(order.totalAmount || order.amount || 0);
  }, 0);

  const stats = [
    {
      title: "Total Orders",
      value: orders.length,
      icon: <FiShoppingBag size={20} />,
      iconColor: "text-brand-700",
      iconBg: "bg-brand-50",
    },
    {
      title: "In Progress",
      value: orders.filter((order) => order.status === "PREPARING").length,
      icon: <FiClock size={20} />,
      iconColor: "text-primary-600",
      iconBg: "bg-primary-50",
    },
    {
      title: "Delivered",
      value: orders.filter((order) => order.status === "DELIVERED").length,
      icon: <FiCheckCircle size={20} />,
      iconColor: "text-primary-600",
      iconBg: "bg-emerald-50",
    },
    {
      title: "Cancelled",
      value: orders.filter((order) => order.status === "REJECTED").length,
      icon: <FiXCircle size={20} />,
      iconColor: "text-rose-600",
      iconBg: "bg-rose-50",
    },
    {
      title: "Total Revenue",
      value: `₹${totalRevenue.toLocaleString("en-IN")}`,
      icon: <RiMoneyRupeeCircleFill size={20} />,
      iconColor: "text-purple-600",
      iconBg: "bg-purple-50",
    },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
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

export default OrderStatusCards;
