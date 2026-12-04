import { X as FiX } from "lucide-react";
import { useState } from "react";
import API_BASE_URL from "@/config/api.js";

const LowStockItemsReorderModal = ({ item, onClose }) => {
  const [quantity, setQuantity] = useState(item?.reorderQuantity || 0);

  if (!item) return null;

  const totalCost = Number(quantity || 0) * Number(item.costPerUnit || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const orderQuantity = Number(quantity);
      const unitCost = Number(item.costPerUnit || 0);
      const orderTotalCost = orderQuantity * unitCost;

      if (!orderQuantity || orderQuantity <= 0) {
        throw new Error("Invalid order quantity");
      }

      const response = await fetch(`${API_BASE_URL}/inventory/receive`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inventoryItemId: item._id,
          quantityReceived: orderQuantity,
          unitCost,
          totalCost: orderTotalCost,
          unit: item.unit,
          category: item.category,
          supplierName: "Low Stock Reorder",
          batchNumber: `REORDER-${Date.now()}`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to reorder item");
      }

      onClose(true);
    } catch (error) {
      console.error("Reorder error:", error);
    }
  };

  return (
    <div className="bg-background-100/60 fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="border-surface-200 bg-background-100 w-full max-w-lg rounded-xl border shadow-xl">
        <div className="border-surface-200 flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-brand-900 text-base font-semibold">
              Reorder Item
            </h2>

            <p className="text-surface-600 mt-1 text-xs">
              Create a reorder request for this item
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

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div className="border-surface-200 bg-background-50 rounded-lg border p-4">
            <p className="text-surface-600 text-xs">Item</p>

            <p className="text-brand-900 mt-1 text-sm font-semibold">
              {item.name}
            </p>

            <p className="text-surface-600 mt-1 text-xs">{item.category}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-surface-600 text-xs">Current Stock</p>

              <p className="text-brand-900 mt-1 text-sm">
                {item.currentStock} {item.unit}
              </p>
            </div>

            <div>
              <p className="text-surface-600 text-xs">Recommended Quantity</p>

              <p className="text-primary-600 mt-1 text-sm font-medium">
                {item.reorderQuantity} {item.unit}
              </p>
            </div>
          </div>

          <div>
            <label className="text-surface-600 text-xs font-medium">
              Order Quantity
              <span className="ml-1 text-rose-600">*</span>
            </label>

            <div className="mt-1 flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="focus:border-white-400 border-surface-200 bg-background-50 text-brand-900 w-full rounded-lg border px-3 py-2 text-sm outline-none"
              />

              <span className="text-surface-600 text-sm">{item.unit}</span>
            </div>
          </div>

          <div>
            <p className="text-surface-600 text-xs">Cost Per Unit</p>

            <p className="text-brand-900 mt-1 text-sm">
              ₹{Number(item.costPerUnit || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div className="bg-primary-500/5 rounded-lg border border-emerald-500/20 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-surface-600 text-xs">Estimated Total</span>

              <span className="text-primary-600 text-base font-semibold">
                ₹{totalCost.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          <div className="border-surface-200 flex justify-end gap-2 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="border-surface-200 text-surface-600 hover:bg-background-100 rounded-lg border px-4 py-2 text-xs font-medium transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="hover:bg-white-400 bg-primary-500 rounded-lg px-4 py-2 text-xs font-semibold text-white transition"
            >
              Confirm Reorder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LowStockItemsReorderModal;
