import { X as FiX } from "lucide-react";
import { useState } from "react";
const CurrentStock = ({ item }) => {
  const [showDetails, setShowDetails] = useState(false);

  if (!item) {
    return (
      <div className="border-surface-200 bg-background-50 rounded-xl border p-4">
        <h3 className="text-brand-900 text-sm font-semibold">Current Stock</h3>

        <p className="text-surface-600 mt-6 text-center text-xs">
          Select an inventory item
        </p>
      </div>
    );
  }

  const isLowStock = item.currentStock <= item.minimumStock;

  return (
    <>
      <div className="border-surface-200 bg-background-50 rounded-xl border p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-brand-900 text-sm font-semibold">
            Current Stock
          </h3>

          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="hover:text-brand-900-300 text-primary-600 text-[10px] font-medium transition"
          >
            View Details
          </button>

          <span
            className={`rounded-full px-2 py-1 text-[10px] font-medium ${
              isLowStock
                ? "bg-rose-50 text-rose-600"
                : "text-primary-600 bg-emerald-50"
            }`}
          >
            {isLowStock ? "Low Stock" : "In Stock"}
          </span>
        </div>

        <div className="mt-5">
          <p className="text-surface-600 text-xs">{item.category}</p>

          <h4 className="text-brand-900 mt-1 text-base font-semibold">
            {item.name}
          </h4>

          <div className="mt-4 flex items-end gap-2">
            <span className="text-primary-600 text-3xl font-bold">
              {item.currentStock}
            </span>

            <span className="text-surface-600 mb-1 text-xs">{item.unit}</span>
          </div>

          <p className="text-surface-600 mt-2 text-xs">
            Minimum stock: {item.minimumStock} {item.unit}
          </p>
        </div>
      </div>

      {showDetails && (
        <div className="bg-background-100/60 fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="border-surface-200 bg-background-50 w-full max-w-md rounded-xl border p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-brand-900 text-sm font-semibold">
                Item Details
              </h3>

              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="text-surface-600 hover:text-brand-900 transition"
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <Detail label="Item Name" value={item.name} />
              <Detail label="Category" value={item.category} />
              <Detail
                label="Current Stock"
                value={`${item.currentStock} ${item.unit}`}
              />
              <Detail
                label="Minimum Stock"
                value={`${item.minimumStock} ${item.unit}`}
              />
              <Detail label="Unit" value={item.unit} />

              <Detail
                label="Status"
                value={isLowStock ? "Low Stock" : "In Stock"}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const Detail = ({ label, value }) => {
  return (
    <div className="border-surface-200 flex items-center justify-between border-b pb-3">
      <span className="text-surface-600 text-xs">{label}</span>

      <span className="text-surface-600 text-xs font-medium">{value}</span>
    </div>
  );
};

export default CurrentStock;
