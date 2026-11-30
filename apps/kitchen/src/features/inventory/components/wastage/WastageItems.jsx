import {
  Info as FiInfo,
  CheckCircle2 as FiCheckCircle,
  X as FiX,
} from "lucide-react";
import { useState } from "react";
import API_BASE_URL from "@/config/api.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const QuickInsightsCard = () => (
  <div className="rounded-xl border border-red-900/50 bg-rose-50/20 p-4">
    <div className="mb-2 flex items-center gap-2">
      <FiInfo className="text-rose-600" size={16} />
      <h3 className="text-sm font-semibold text-rose-600">Quick Insights</h3>
    </div>
    <p className="text-surface-600 text-xs">
      Expired items account for 45% of total wastage. Consider better stock
      rotation (FEFO).
    </p>
  </div>
);

const TipsCard = () => (
  <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
    <h3 className="text-surface-600 mb-3 text-sm font-semibold">
      Tips to Reduce Wastage
    </h3>
    <ul className="space-y-2">
      {[
        "Use FIFO/FEFO for stock rotation",
        "Monitor expiry dates regularly",
        "Order optimal quantities",
        "Store items at correct temperature",
      ].map((tip) => (
        <li
          key={tip}
          className="text-surface-600 flex items-start gap-2 text-xs"
        >
          <FiCheckCircle
            className="text-primary-600 mt-0.5 shrink-0"
            size={13}
          />
          {tip}
        </li>
      ))}
    </ul>
  </div>
);

const Modal = ({ title, onClose, children }) => (
  <div className="bg-background-100/60 fixed inset-0 z-50 flex items-center justify-center p-4">
    <div className="border-surface-200 bg-background-50 max-h-[80vh] w-full max-w-md overflow-y-auto rounded-xl border p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-brand-900 text-base font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-surface-600 hover:text-brand-900"
        >
          <FiX size={18} />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const TopWastedItemsCard = ({ refreshKey }) => {
  const [showModal, setShowModal] = useState(false);

  const { data: items = [] } = useAsyncData(
    async (signal) => {
      const res = await fetch(
        `${API_BASE_URL}/inventory/wastage/top-items?period=This Month&limit=5`,
        { signal },
      );
      const data = await res.json();
      return data.data || [];
    },
    [refreshKey],
  );

  const maxQty = Math.max(...items.map((i) => i.quantity), 1);

  const renderList = (list) => (
    <div className="space-y-3">
      {list.map((item) => (
        <div key={item.itemName} className="flex items-center gap-3">
          <div className="text-surface-600 w-20 shrink-0 text-xs">
            {item.itemName}
          </div>
          <div className="bg-background-100 h-1.5 flex-1 rounded-full">
            <div
              className="h-1.5 rounded-full bg-orange-500"
              style={{ width: `${(item.quantity / maxQty) * 100}%` }}
            />
          </div>
          <span className="text-surface-600 w-14 shrink-0 text-right text-xs">
            {item.quantity} {item.unit}
          </span>
        </div>
      ))}
      {list.length === 0 && (
        <p className="text-surface-600 text-xs">No data for this period.</p>
      )}
    </div>
  );

  return (
    <>
      <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-surface-600 text-sm font-semibold">
            Top Wasted Items
          </h3>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="text-primary-600 text-xs hover:underline"
          >
            View All
          </button>
        </div>
        {renderList(items.slice(0, 5))}
      </div>

      {showModal && (
        <Modal title="Top Wasted Items" onClose={() => setShowModal(false)}>
          {renderList(items)}
        </Modal>
      )}
    </>
  );
};

const MonthlyWastageTrendCard = ({ refreshKey }) => {
  const [showModal, setShowModal] = useState(false);

  const { data: trend = [] } = useAsyncData(
    async (signal) => {
      const res = await fetch(
        `${API_BASE_URL}/inventory/wastage/trend?months=6`,
        { signal },
      );
      const data = await res.json();
      return data.data || [];
    },
    [refreshKey],
  );

  const maxQty = Math.max(...trend.map((t) => t.quantity), 1);

  const renderBars = (list, height = "h-24") => (
    <div className={`flex items-end justify-between gap-2 ${height}`}>
      {list.map((t) => (
        <div key={t.month} className="flex flex-1 flex-col items-center gap-1">
          <div className="flex h-full w-full items-end">
            <div
              className="bg-primary-500 w-full rounded-t"
              style={{ height: `${Math.max((t.quantity / maxQty) * 100, 4)}%` }}
              title={`${t.quantity} kg`}
            />
          </div>
          <span className="text-surface-600 text-[10px]">{t.month}</span>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-surface-600 text-sm font-semibold">
            Monthly Wastage Trend
          </h3>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="text-primary-600 text-xs hover:underline"
          >
            View Report
          </button>
        </div>
        {renderBars(trend)}
      </div>

      {showModal && (
        <Modal
          title="Monthly Wastage Trend"
          onClose={() => setShowModal(false)}
        >
          {renderBars(trend, "h-40")}
          <div className="mt-4 space-y-1">
            {trend.map((t) => (
              <div
                key={t.month}
                className="text-surface-600 flex justify-between text-xs"
              >
                <span>{t.month}</span>
                <span>{t.quantity} kg</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
};

const WastageItems = ({ refreshKey }) => {
  return (
    <div className="space-y-4">
      <QuickInsightsCard />
      <TipsCard />
      <TopWastedItemsCard refreshKey={refreshKey} />
      <MonthlyWastageTrendCard refreshKey={refreshKey} />
    </div>
  );
};

export default WastageItems;
