import {
  ArrowUp as FiArrowUp,
  ArrowDown as FiArrowDown,
  X as FiX,
} from "lucide-react";
import { useState } from "react";
import API_BASE_URL from "@/config/api.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const timeAgo = (date) => {
  const diffMs = Date.now() - new Date(date).getTime();
  const diffMin = Math.round(diffMs / 60000);

  if (diffMin < 60) {
    return `${diffMin} min${diffMin !== 1 ? "s" : ""} ago`;
  }

  const diffHr = Math.round(diffMin / 60);

  if (diffHr < 24) {
    return `${diffHr} hour${diffHr !== 1 ? "s" : ""} ago`;
  }

  const diffDay = Math.round(diffHr / 24);

  return `${diffDay} day${diffDay !== 1 ? "s" : ""} ago`;
};

const ActivityRow = ({ activity }) => {
  const isReceived = activity.activityType === "RECEIVED";

  return (
    <div className="flex items-center gap-3">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          isReceived
            ? "text-primary-600 bg-emerald-50"
            : "bg-orange-950 text-orange-400"
        }`}
      >
        {isReceived ? <FiArrowDown size={13} /> : <FiArrowUp size={13} />}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-surface-600 truncate text-xs">
          {isReceived ? "Stock Received" : "Stock Used"} — {activity.itemName}
        </p>

        <p className="text-surface-600 text-[10px]">
          {activity.quantity} {activity.unit}
        </p>
      </div>

      <span className="text-surface-600 shrink-0 text-[10px]">
        {timeAgo(activity.date)}
      </span>
    </div>
  );
};

const ViewAllModal = ({ activities, onClose }) => (
  <div
    className="bg-background-100/30 absolute inset-0 z-[100] flex items-center justify-center px-4"
    onClick={onClose}
  >
    <div
      className="border-surface-200 bg-background-100 max-h-[80vh] w-full max-w-md overflow-y-auto rounded-xl border shadow-2xl"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
        <h2 className="text-brand-900 text-base font-semibold">
          Recent Stock Activities
        </h2>

        <button
          type="button"
          onClick={onClose}
          className="text-surface-600 hover:bg-background-100 hover:text-brand-900 flex h-8 w-8 items-center justify-center rounded-lg transition"
        >
          <FiX size={18} />
        </button>
      </div>

      <div className="space-y-4 p-5">
        {activities.map((activity) => (
          <ActivityRow
            key={`${activity.activityType}-${activity._id}`}
            activity={activity}
          />
        ))}
      </div>
    </div>
  </div>
);

const RecentActivitiesCard = ({ refreshKey }) => {
  const [showModal, setShowModal] = useState(false);

  const { data: activities = [] } = useAsyncData(
    async (signal) => {
      const [purchaseRes, usageRes] = await Promise.all([
        fetch(`${API_BASE_URL}/inventory/purchase-history`, { signal }),
        fetch(`${API_BASE_URL}/inventory/usage`, { signal }),
      ]);

      const purchaseData = await purchaseRes.json();
      const usageData = await usageRes.json();

      if (!purchaseRes.ok || !usageRes.ok) {
        throw new Error("Failed to load inventory activities");
      }

      const purchases = Array.isArray(purchaseData.data)
        ? purchaseData.data
        : [];

      const usage = Array.isArray(usageData.data) ? usageData.data : [];

      const purchaseActivities = purchases.map((item) => ({
        _id: item._id,
        activityType: "RECEIVED",
        itemName: item.inventoryItem?.name || "Unknown Item",
        quantity: item.quantity || 0,
        unit: item.unit || item.inventoryItem?.unit || "",
        date: item.createdAt || item.purchaseDate,
      }));

      const usageActivities = usage.map((item) => ({
        _id: item._id,
        activityType: "USED",
        itemName: item.inventoryItem?.name || "Unknown Item",
        quantity: item.quantityUsed || 0,
        unit: item.unit || item.inventoryItem?.unit || "",
        date: item.createdAt || item.usedDate,
      }));

      return [...purchaseActivities, ...usageActivities]
        .toSorted((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 20);
    },
    [refreshKey],
  );

  return (
    <>
      <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-surface-600 text-sm font-semibold">
            Recent Stock Activities
          </h3>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="text-primary-600 text-xs hover:underline"
          >
            View All
          </button>
        </div>

        <div className="space-y-3">
          {activities.length === 0 ? (
            <p className="text-surface-600 text-xs">No recent activity.</p>
          ) : (
            activities
              .slice(0, 5)
              .map((activity) => (
                <ActivityRow
                  key={`${activity.activityType}-${activity._id}`}
                  activity={activity}
                />
              ))
          )}
        </div>
      </div>

      {showModal && (
        <ViewAllModal
          activities={activities}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
};

export default RecentActivitiesCard;
