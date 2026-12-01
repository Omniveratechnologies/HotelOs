import {
  Clipboard as FiClipboard,
  FileText as FiFileText,
  CheckCircle2 as FiCheckCircle,
  Clock as FiClock,
  Package as FiPackage,
  X as FiXCircle,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";

const PurchaseOrderCards = ({ summary }) => {
  const cards = [
    {
      title: "Total POs",
      value: summary.totalOrders,
      icon: <FiClipboard size={18} />,
      iconColor: "text-brand-700",
      iconBg: "bg-brand-50",
    },
    {
      title: "Draft",
      value: summary.draftOrders,
      icon: <FiFileText size={18} />,
      iconColor: "text-surface-600",
      iconBg: "bg-background-100",
    },
    {
      title: "Confirmed",
      value: summary.confirmedOrders,
      icon: <FiCheckCircle size={18} />,
      iconColor: "text-primary-600",
      iconBg: "bg-emerald-50",
    },
    {
      title: "Partially Received",
      value: summary.partiallyReceivedOrders,
      icon: <FiClock size={18} />,
      iconColor: "text-primary-600",
      iconBg: "bg-primary-50",
    },
    {
      title: "Received",
      value: summary.receivedOrders,
      icon: <FiPackage size={18} />,
      iconColor: "text-primary-600",
      iconBg: "bg-green-950",
    },
    {
      title: "Cancelled",
      value: summary.cancelledOrders,
      icon: <FiXCircle size={18} />,
      iconColor: "text-rose-600",
      iconBg: "bg-rose-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <StatusCard
          key={card.title}
          icon={card.icon}
          title={card.title}
          value={card.value}
          iconColor={card.iconColor}
          iconBg={card.iconBg}
        />
      ))}
    </div>
  );
};

export default PurchaseOrderCards;
