import { EMPTY_ARRAY } from "@/constants/defaults.js";

const ReorderSummaryCard = ({ items = EMPTY_ARRAY }) => {
  const totalItems = items.length;

  const totalRecommendedQty = items.reduce(
    (total, item) => total + Number(item.reorderQuantity || 0),
    0,
  );

  const estimatedPurchaseValue = items.reduce(
    (total, item) => total + Number(item.estimatedPurchaseValue || 0),
    0,
  );

  return (
    <div className="bg-slate border-surface-200 rounded-lg border p-3">
      <h3 className="text-brand-900-800 mb-3 text-xs font-semibold">
        Reorder Summary
      </h3>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-brand-900-500 text-[10px]">Total Items</span>

          <span className="text-brand-900-800 text-[10px] font-semibold">
            {totalItems}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-brand-900-500 text-[10px]">
            Total Recommended Qty
          </span>

          <span className="text-brand-900-800 text-[10px] font-semibold">
            {totalRecommendedQty}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-brand-900-500 text-[10px]">
            Estimated Purchase Value
          </span>

          <span className="text-brand-900-800 text-[10px] font-semibold">
            ₹{estimatedPurchaseValue.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ReorderSummaryCard;
