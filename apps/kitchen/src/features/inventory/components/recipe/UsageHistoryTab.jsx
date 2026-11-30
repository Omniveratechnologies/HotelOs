import { Clock as FiClock, TrendingUp as FiTrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import API_BASE_URL from "@/config/api.js";

const UsageHistoryTab = ({ recipeId }) => {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!recipeId) return;

    fetch(`${API_BASE_URL}/inventory/recipes/${recipeId}/usage-history`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setHistory(data?.data || null))
      .catch(() => setHistory(null))
      .finally(() => setLoading(false));
  }, [recipeId]);

  if (loading) {
    return (
      <div className="text-surface-600 py-10 text-center text-sm">
        Loading...
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="bg-slate border-surface-200/70 rounded-xl border p-10 text-center">
        <FiClock size={32} className="mx-auto mb-3 text-gray-700" />
        <p className="text-surface-600 text-sm font-medium">
          No usage history yet
        </p>
        <p className="text-surface-600 mt-1 text-xs">
          Once this recipe is linked to orders, how often it's been prepared
          will show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-slate border-surface-200/70 rounded-xl border p-5">
      <h2 className="text-brand-900 mb-4 flex items-center gap-2 text-base font-semibold">
        <FiTrendingUp size={16} className="text-primary-600" />
        Usage History
      </h2>

      <div className="space-y-3">
        {history.map((entry, i) => (
          <div
            key={
              entry._id ||
              entry.id ||
              `${entry.date}-${entry.quantityPrepared}-${i}`
            }
            className="border-surface-200/60 flex items-center justify-between border-b pb-3 text-sm"
          >
            <span className="text-surface-600">{entry.date}</span>
            <span className="text-surface-600">
              {entry.quantityPrepared} servings
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UsageHistoryTab;
