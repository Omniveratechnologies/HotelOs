import { PieChart as FiPieChart } from "lucide-react";
import CostSummaryCard from "./CostSummaryCard.jsx";
import ProfitabilityAnalysisCard from "./ProfitabilityAnalysisCard.jsx";

const CostProfitabilityTab = ({ form, onChange }) => {
  const ingredients = form.ingredients || [];

  const totalIngredientCost = ingredients.reduce(
    (sum, ingredient) => sum + Number(ingredient.totalCost || 0),
    0,
  );

  const maxCost = Math.max(
    ...ingredients.map((ingredient) => Number(ingredient.totalCost || 0)),
    1,
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_340px]">
      <div className="bg-slate border-surface-200/70 rounded-xl border p-5">
        <h2 className="text-brand-900 mb-4 flex items-center gap-2 text-base font-semibold">
          <FiPieChart size={16} className="text-primary-600" />
          Ingredient Cost Breakdown
        </h2>

        {ingredients.length === 0 ? (
          <p className="text-surface-600 py-10 text-center text-sm">
            Add ingredients in the Recipe Details tab to see the cost breakdown.
          </p>
        ) : (
          <div className="space-y-3">
            {ingredients.map((ingredient, index) => {
              const totalCost = Number(ingredient.totalCost || 0);

              const itemName =
                ingredient.inventoryItem?.name ||
                ingredient.inventoryItemName ||
                "Ingredient";

              const percentage = (totalCost / maxCost) * 100;

              return (
                <div
                  key={ingredient._id || index}
                  className="flex items-center gap-3"
                >
                  <span className="text-surface-600 w-32 shrink-0 truncate text-xs">
                    {itemName}
                  </span>

                  <div className="bg-background-100 h-2 flex-1 rounded-full">
                    <div
                      className="bg-primary-500 h-2 rounded-full"
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>

                  <span className="text-surface-600 w-16 shrink-0 text-right text-xs">
                    ₹{totalCost.toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="border-surface-200 mt-5 flex items-center justify-between border-t pt-4 text-sm">
          <span className="text-surface-600">Total Ingredient Cost</span>

          <span className="text-brand-900 font-semibold">
            ₹{totalIngredientCost.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="space-y-5">
        <CostSummaryCard form={form} onChange={onChange} />

        <ProfitabilityAnalysisCard form={form} />
      </div>
    </div>
  );
};

export default CostProfitabilityTab;
