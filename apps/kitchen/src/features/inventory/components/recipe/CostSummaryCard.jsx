import { Info as FiInfo } from "lucide-react";
const CostSummaryCard = ({ form, onChange }) => {
  const totalIngredientCost = (form.ingredients || []).reduce(
    (sum, i) => sum + Number(i.totalCost || 0),
    0,
  );
  const packagingCost = Number(form.packagingCost || 0);
  const preparationOverhead = Number(form.preparationOverhead || 0);
  const totalFoodCost =
    totalIngredientCost + packagingCost + preparationOverhead;

  return (
    <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
      <h3 className="text-surface-600 mb-4 text-sm font-semibold">
        Cost Summary (per serving)
      </h3>

      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-surface-600">Total Ingredient Cost</span>
          <span className="text-surface-600 font-medium">
            ₹{totalIngredientCost.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-600 flex items-center gap-1">
            Packaging Cost
            <FiInfo size={11} className="text-surface-600" />
          </span>
          <input
            type="number"
            name="packagingCost"
            value={form.packagingCost}
            onChange={onChange}
            className="border-surface-200 bg-background-50 text-brand-900 w-20 rounded border px-2 py-1 text-right text-xs outline-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-600 flex items-center gap-1">
            Preparation Overhead
            <FiInfo size={11} className="text-surface-600" />
          </span>
          <input
            type="number"
            name="preparationOverhead"
            value={form.preparationOverhead}
            onChange={onChange}
            className="border-surface-200 bg-background-50 text-brand-900 w-20 rounded border px-2 py-1 text-right text-xs outline-none"
          />
        </div>

        <div className="border-surface-200 flex items-center justify-between border-t pt-3">
          <span className="text-surface-600 font-semibold">
            Total Food Cost
          </span>
          <span className="text-brand-900 text-base font-bold">
            ₹{totalFoodCost.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default CostSummaryCard;
