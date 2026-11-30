import {
  BarChart3 as FiBarChart2,
  Monitor as FiMonitor,
  Smile as FiSmile,
  UserPlus as FiUserPlus,
} from "lucide-react";
const ACTIONS = [
  ["addStaff", "Add Staff", FiUserPlus, "bg-emerald-50 text-primary-600"],
  ["registerFace", "Register Face", FiSmile, "bg-brand-50 text-brand-700"],
  ["createDevice", "Create Device", FiMonitor, "bg-purple-50 text-purple-600"],
  ["viewReports", "View Reports", FiBarChart2, "bg-orange-950 text-orange-400"],
];
const QuickActionsCard = ({ onGo }) => (
  <section
    aria-label="Quick actions"
    className="border-surface-200 rounded-lg border p-4"
  >
    <h2 className="text-brand-900 mb-3 text-sm font-semibold">Quick Actions</h2>
    <div className="grid grid-cols-2 gap-2.5">
      {ACTIONS.map(([key, label, Icon, tone]) => (
        <button
          key={key}
          type="button"
          onClick={() => onGo(key)}
          className="border-surface-200 bg-background-100 text-surface-600 flex items-center gap-2 rounded-lg border px-3 py-3 text-left text-[11px] font-medium transition hover:bg-white"
        >
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}
          >
            <Icon size={15} />
          </span>
          {label}
        </button>
      ))}
    </div>
  </section>
);

export default QuickActionsCard;
