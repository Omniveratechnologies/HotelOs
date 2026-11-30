import { X as FiX, AlertTriangle as FiAlertTriangle } from "lucide-react";
import { useState } from "react";
import API_BASE_URL from "@/config/api.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const ViewAllModal = ({ title, items, onClose }) => (
  <div
    className="bg-background-100/30 fixed inset-0 z-[100] flex items-center justify-center px-4"
    onClick={onClose}
  >
    <div
      className="border-surface-200 bg-background-100 max-h-[80vh] w-full max-w-md overflow-y-auto rounded-xl border shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
        <h2 className="text-brand-900 text-base font-semibold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-surface-600 hover:bg-background-100 hover:text-brand-900 flex h-8 w-8 items-center justify-center rounded-lg transition"
        >
          <FiX size={18} />
        </button>
      </div>

      <div className="space-y-3 p-5">
        {items.length === 0 ? (
          <p className="text-surface-600 text-sm">Nothing to show.</p>
        ) : (
          items.map((item) => (
            <div
              key={item._id}
              className="flex items-center justify-between text-sm"
            >
              <span className="text-surface-600">{item.name}</span>
              <span className="font-medium text-rose-600">
                {item.currentStock} {item.unit} left
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);

const LowStockAlertsCard = ({ refreshKey }) => {
  const [showModal, setShowModal] = useState(false);

  const { data: items = [] } = useAsyncData(
    (signal) =>
      fetch(`${API_BASE_URL}/inventory/low-stock`, { signal })
        .then((res) => res.json())
        .then((data) => data.data || []),
    [refreshKey],
  );

  return (
    <>
      <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-surface-600 flex items-center gap-2 text-sm font-semibold">
            <FiAlertTriangle className="text-rose-600" size={14} />
            Low Stock Alerts
          </h3>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="text-primary-600 text-xs hover:underline"
          >
            View All
          </button>
        </div>

        <div className="space-y-2">
          {items.length === 0 ? (
            <p className="text-surface-600 text-xs">
              All items are above minimum stock.
            </p>
          ) : (
            items.slice(0, 5).map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between text-xs"
              >
                <span className="text-surface-600">{item.name}</span>
                <span className="font-medium text-rose-600">
                  {item.currentStock} {item.unit} left
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {showModal && (
        <ViewAllModal
          title="Low Stock Alerts"
          items={items}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
};

export default LowStockAlertsCard;
