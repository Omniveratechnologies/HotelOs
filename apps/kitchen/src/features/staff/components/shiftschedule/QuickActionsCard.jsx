import {
  Clock as FiClock,
  FileText as FiFileText,
  UserPlus as FiUserPlus,
  Zap as FiZap,
} from "lucide-react";
const ACTIONS = [
  {
    key: "manage",
    icon: FiClock,
    title: "Manage Shifts",
    subtitle: "Create / Edit shifts",
    tone: "text-primary-600 bg-emerald-50",
  },
  {
    key: "auto",
    icon: FiZap,
    title: "Auto Schedule",
    subtitle: "Assign shifts automatically",
    tone: "text-brand-700 bg-brand-50",
  },
  {
    key: "bulk",
    icon: FiUserPlus,
    title: "Bulk Assign",
    subtitle: "Assign multiple staff",
    tone: "text-purple-600 bg-purple-50",
  },
  {
    key: "reports",
    icon: FiFileText,
    title: "Shift Reports",
    subtitle: "View shift-wise reports",
    tone: "text-primary-600 bg-primary-50",
  },
];

const QuickActionsCard = ({ onAction }) => (
  <section
    aria-label="Quick actions"
    className="border-surface-200 rounded-lg border p-4"
  >
    <h2 className="text-brand-900 mb-3 text-sm font-semibold">Quick Actions</h2>
    <div className="grid grid-cols-2 gap-3">
      {ACTIONS.map(({ key, icon: Icon, title, subtitle, tone }) => (
        <button
          key={key}
          type="button"
          onClick={() => onAction(key)}
          className="border-surface-200 bg-background-100 hover:border-surface-200 flex items-center gap-2.5 rounded-lg border px-2.5 py-3 text-left transition hover:bg-white"
        >
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}
          >
            <Icon size={16} />
          </span>
          <span className="min-w-0">
            <span className="text-brand-900 block text-xs leading-tight font-semibold">
              {title}
            </span>
            <span className="text-surface-600 block text-[10px] leading-tight">
              {subtitle}
            </span>
          </span>
        </button>
      ))}
    </div>
  </section>
);

export default QuickActionsCard;
