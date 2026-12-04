import {
  Plus as FiPlus,
  Truck as FiTruck,
  Minus as FiMinusCircle,
  SlidersHorizontal as FiSliders,
  FileText as FiFileText,
} from "lucide-react";
import { useNavigate } from "react-router";
const ACTIONS = [
  {
    label: "Add New Item",
    sub: "Add a new inventory item",
    icon: FiPlus,
    color: "text-primary-600",
    bg: "bg-emerald-50",
    path: "/inventory/add-item",
  },
  {
    label: "Receive Stock",
    sub: "Add incoming stock",
    icon: FiTruck,
    color: "text-brand-700",
    bg: "bg-brand-50",
    path: "/inventory/add-stock",
  },
  {
    label: "Stock Out / Usage",
    sub: "Record item usage",
    icon: FiMinusCircle,
    color: "text-orange-400",
    bg: "bg-orange-950",
    path: "/inventory/stock-out",
  },
  {
    label: "Adjust Stock",
    sub: "Manual stock adjustment",
    icon: FiSliders,
    color: "text-purple-600",
    bg: "bg-purple-50",
    path: "/inventory/stock-adjustment",
  },
  {
    label: "Create Purchase Order",
    sub: "Order from suppliers",
    icon: FiFileText,
    color: "text-primary-600",
    bg: "bg-primary-50",
    path: "/inventory/purchase-orders/create-purchase-order",
  },
];

const QuickActionsCard = () => {
  const navigate = useNavigate();

  return (
    <div className="bg-slate border-surface-200/70 rounded-xl border p-4">
      <h3 className="text-surface-600 mb-3 text-sm font-semibold">
        Quick Actions
      </h3>

      <div className="space-y-2">
        {ACTIONS.map(({ label, sub, icon: Icon, color, bg, path }) => (
          <button
            key={label}
            type="button"
            onClick={() => navigate(path)}
            className="border-surface-200 hover:bg-background-100/50 flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bg} ${color}`}
            >
              <Icon size={16} />
            </span>
            <span className="min-w-0">
              <p className="text-brand-900 truncate text-sm font-medium">
                {label}
              </p>
              <p className="text-surface-600 truncate text-xs">{sub}</p>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickActionsCard;
