import {
  Trash2 as FiTrash2,
  FileText as FiFileText,
  BarChart3 as FiBarChart2,
  Circle as FaRupeeSign,
} from "lucide-react";
import StatusCard from "@/components/ui/StatusCard.jsx";
import API_BASE_URL from "@/config/api.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const fmt = (n) => Number(n || 0).toLocaleString("en-IN");

const WastageStatusCards = ({ refreshKey }) => {
  const { data: summary } = useAsyncData(
    async (signal) => {
      const res = await fetch(
        `${API_BASE_URL}/inventory/wastage/summary?period=This Month`,
        { signal },
      );
      const data = await res.json();
      return data.data;
    },
    [refreshKey],
  );

  const qtyChange = summary?.percentChangeQty;
  const costChange = summary?.percentChangeCost;

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <StatusCard
        icon={<FiTrash2 size={18} />}
        title="Total Wastage (This Month)"
        value={`${fmt(summary?.totalWastageQuantity)} kg`}
        subtitle={
          qtyChange !== null && qtyChange !== undefined
            ? `${qtyChange >= 0 ? "↑" : "↓"} ${Math.abs(qtyChange)}% from last month`
            : undefined
        }
        iconColor="text-rose-600"
        iconBg="bg-rose-50"
        subtitleColor={qtyChange >= 0 ? "text-rose-600" : "text-primary-600"}
      />

      <StatusCard
        icon={<FaRupeeSign size={16} />}
        title="Total Wastage Cost"
        value={`₹${fmt(summary?.totalWastageCost)}`}
        subtitle={
          costChange !== null && costChange !== undefined
            ? `${costChange >= 0 ? "↑" : "↓"} ${Math.abs(costChange)}% from last month`
            : undefined
        }
        iconColor="text-primary-600"
        iconBg="bg-primary-50"
        subtitleColor={costChange >= 0 ? "text-rose-600" : "text-primary-600"}
      />

      <StatusCard
        icon={<FiFileText size={18} />}
        title="Wastage Records"
        value={fmt(summary?.totalRecords)}
        iconColor="text-purple-600"
        iconBg="bg-purple-50"
      />

      <StatusCard
        icon={<FiBarChart2 size={18} />}
        title="Top Reason"
        value={summary?.topReason?.label || "-"}
        subtitle={
          summary?.topReason
            ? `${summary.topReason.percentOfTotal}% of total wastage`
            : undefined
        }
        iconColor="text-primary-600"
        iconBg="bg-emerald-50"
      />
    </div>
  );
};

export default WastageStatusCards;
