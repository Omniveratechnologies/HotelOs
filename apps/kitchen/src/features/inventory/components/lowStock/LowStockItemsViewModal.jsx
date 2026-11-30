import { X as FiX } from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge.jsx";

const LowStockItemsViewModal = ({ item, onClose }) => {
  if (!item) return null;

  return (
    <div className="bg-background-100/60 fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="border-surface-200 bg-background-100 w-full max-w-lg rounded-xl border shadow-xl">
        <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-brand-900 text-base font-semibold">
              Item Details
            </h2>

            <p className="text-surface-600 mt-1 text-xs">
              Low stock information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-2 transition"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 px-5 py-5">
          <div>
            <p className="text-surface-600 text-xs">Item</p>
            <p className="text-brand-900 mt-1 text-sm font-medium">
              {item.name}
            </p>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Category</p>
            <p className="text-surface-600 mt-1 text-sm">{item.category}</p>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Current Stock</p>
            <p className="text-brand-900 mt-1 text-sm font-medium">
              {item.currentStock} {item.unit}
            </p>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Minimum Stock</p>
            <p className="text-surface-600 mt-1 text-sm">
              {item.minimumStock} {item.unit}
            </p>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Recommended Order Qty</p>
            <p className="text-primary-600 mt-1 text-sm font-medium">
              {item.reorderQuantity} {item.unit}
            </p>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Cost Per Unit</p>
            <p className="text-surface-600 mt-1 text-sm">
              ₹{Number(item.costPerUnit || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Estimated Purchase Value</p>
            <p className="text-primary-600 mt-1 text-sm font-medium">
              ₹
              {Number(item.estimatedPurchaseValue || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Status</p>
            <div className="mt-1">
              <StatusBadge status={item.status} />
            </div>
          </div>
        </div>

        <div className="border-surface-200 flex justify-end border-t px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-lg border px-4 py-2 text-xs font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default LowStockItemsViewModal;
