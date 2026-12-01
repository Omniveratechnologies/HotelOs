import {
  AlertCircle as FiAlertCircle,
  ShoppingCart as FiShoppingCart,
  Package as FiPackage,
  Circle as FaRupeeSign,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const LowStockItemsCard = ({ items = EMPTY_ARRAY }) => {
  const lowStockCount = items.length;

  const criticalCount = items.filter(
    (item) => item.status === "CRITICAL",
  ).length;

  const reorderCount = items.filter(
    (item) => item.status === "LOW" || item.status === "CRITICAL",
  ).length;

  const estimatedPurchaseValue = items.reduce(
    (total, item) => total + Number(item.estimatedPurchaseValue || 0),
    0,
  );

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatusCard
        icon={<FiPackage size={18} />}
        title="Low Stock Items"
        value={lowStockCount}
        subtitle="Items at or below minimum"
        iconColor="text-rose-600"
        iconBg="bg-rose-50"
        subtitleColor="text-rose-600"
      />

      <StatusCard
        icon={<FiAlertCircle size={18} />}
        title="Critical Items"
        value={criticalCount}
        subtitle="Stock ≤ 25% minimum"
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor="text-primary-600"
      />

      <StatusCard
        icon={<FiShoppingCart size={18} />}
        title="Items Need Reorder"
        value={reorderCount}
        iconColor="text-brand-700"
        iconBg="bg-brand-50"
      />

      <StatusCard
        icon={<FaRupeeSign size={18} />}
        title="Estimated Purchase Value"
        value={`₹${estimatedPurchaseValue.toLocaleString("en-IN")}`}
        subtitle="Based on current price"
        iconColor="text-primary-600"
        iconBg="bg-emerald-50"
        subtitleColor="text-primary-600"
      />
    </div>
  );
};

export default LowStockItemsCard;
