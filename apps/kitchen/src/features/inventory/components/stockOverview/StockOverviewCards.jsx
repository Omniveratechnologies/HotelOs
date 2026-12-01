import {
  AlertTriangle as FiAlertTriangle,
  Box as FiBox,
  CheckCircle2 as FiCheckCircle,
  DollarSign as FiDollarSign,
  X as FiXCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import API_BASE_URL from "@/config/api.js";
import StatusCard from "@/components/ui/StatusCard";

const StockOverviewCards = () => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const fetchInventoryItems = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/inventory/items`);

        if (!response.ok) {
          throw new Error("Failed to fetch inventory items");
        }

        const result = await response.json();

        setItems(result.data || result);
      } catch (error) {
        console.error("Failed to load inventory overview:", error);
      }
    };

    fetchInventoryItems();
  }, []);

  const totalItems = items.length;

  const inStock = items.filter(
    (item) => Number(item.currentStock || 0) > Number(item.minimumStock || 0),
  ).length;

  const lowStock = items.filter(
    (item) =>
      Number(item.currentStock || 0) > 0 &&
      Number(item.currentStock || 0) <= Number(item.minimumStock || 0),
  ).length;

  const outOfStock = items.filter(
    (item) => Number(item.currentStock || 0) <= 0,
  ).length;

  const totalInventoryValue = items.reduce(
    (total, item) =>
      total + Number(item.currentStock || 0) * Number(item.costPerUnit || 0),
    0,
  );

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      <StatusCard
        icon={<FiBox size={19} />}
        title="Total Items"
        value={totalItems}
        subtitle="All inventory items"
        iconColor="text-brand-700"
        iconBg="bg-brand-50"
        subtitleColor="text-surface-600"
      />

      <StatusCard
        icon={<FiCheckCircle size={19} />}
        title="In Stock"
        value={inStock}
        subtitle="Above minimum level"
        iconColor="text-primary-600"
        iconBg="bg-emerald-50"
        subtitleColor="text-primary-600"
      />

      <StatusCard
        icon={<FiAlertTriangle size={19} />}
        title="Low Stock"
        value={lowStock}
        subtitle="Needs attention"
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor="text-primary-600"
      />

      <StatusCard
        icon={<FiXCircle size={19} />}
        title="Out of Stock"
        value={outOfStock}
        subtitle="Reorder needed"
        iconColor="text-rose-600"
        iconBg="bg-rose-50"
        subtitleColor="text-rose-600"
      />

      <StatusCard
        icon={<FiDollarSign size={19} />}
        title="Total Inventory Value"
        value={`₹${totalInventoryValue.toLocaleString("en-IN", {
          maximumFractionDigits: 2,
        })}`}
        subtitle="Current stock value"
        iconColor="text-purple-600"
        iconBg="bg-purple-50"
        subtitleColor="text-purple-600"
      />
    </div>
  );
};

export default StockOverviewCards;
