import {
  Info as FiInfo,
  CheckCircle2 as FiCheckCircle,
  AlertTriangle as FiAlertTriangle,
} from "lucide-react";
const ProfitabilityAnalysisCard = ({ form }) => {
  const totalIngredientCost = (form.ingredients || []).reduce(
    (sum, i) => sum + Number(i.totalCost || 0),
    0,
  );
  const totalFoodCost =
    totalIngredientCost +
    Number(form.packagingCost || 0) +
    Number(form.preparationOverhead || 0);
  const sellingPrice = Number(form.sellingPrice || 0);

  const profitPerServing = sellingPrice - totalFoodCost;
  const foodCostPercent =
    sellingPrice > 0 ? (totalFoodCost / sellingPrice) * 100 : 0;
  const profitMarginPercent =
    sellingPrice > 0 ? (profitPerServing / sellingPrice) * 100 : 0;

  const isGoodMargin = foodCostPercent > 0 && foodCostPercent <= 35;
  const hasData = sellingPrice > 0 && totalFoodCost > 0;

  return (
    <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
      <h3 className="text-surface-600 mb-4 text-sm font-semibold">
        Profitability Analysis
      </h3>

      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-surface-600">Selling Price (per serving)</span>
          <span className="text-surface-600 font-medium">
            ₹{sellingPrice.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-600">Food Cost</span>
          <span className="text-surface-600 font-medium">
            ₹{totalFoodCost.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-600 font-semibold">
            Profit per Serving
          </span>
          <span
            className={`text-base font-bold ${profitPerServing >= 0 ? "text-primary-600" : "text-rose-600"}`}
          >
            ₹{profitPerServing.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-600 flex items-center gap-1">
            Food Cost %
            <FiInfo size={11} className="text-surface-600" />
          </span>
          <span className="text-surface-600 font-medium">
            {foodCostPercent.toFixed(1)}%
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-surface-600 flex items-center gap-1">
            Profit Margin %
            <FiInfo size={11} className="text-surface-600" />
          </span>
          <span className="text-surface-600 font-medium">
            {profitMarginPercent.toFixed(1)}%
          </span>
        </div>
      </div>

      {hasData && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs ${
            isGoodMargin
              ? "text-primary-600 border-emerald-900 bg-emerald-50/40"
              : "bg-primary-50/40 text-primary-600 border-yellow-900"
          }`}
        >
          {isGoodMargin ? (
            <FiCheckCircle size={14} className="mt-0.5 shrink-0" />
          ) : (
            <FiAlertTriangle size={14} className="mt-0.5 shrink-0" />
          )}
          <div>
            <p className="font-semibold">
              {isGoodMargin ? "Good Profit Margin!" : "Margin Needs Attention"}
            </p>
            <p className="mt-0.5 opacity-80">
              {isGoodMargin
                ? "Your food cost is under control."
                : "Consider raising the price or reducing ingredient cost."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfitabilityAnalysisCard;
