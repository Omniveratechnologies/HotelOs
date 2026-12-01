import { Check as FiCheck } from "lucide-react";
import { REPORT_TYPES } from "../utils/exportReport.constants.js";

const ExportReportStatusCards = ({
  selected,
  onSelect,
  reports = REPORT_TYPES,
}) => {
  return (
    <div
      role="radiogroup"
      aria-label="Report type"
      className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-5"
    >
      {reports.map(
        ({ value, label, description, icon: Icon, iconBg, iconColor }) => {
          const active = selected === value;

          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(value)}
              className={`relative flex min-w-0 items-center gap-3 rounded-lg border px-4 py-3 text-left transition focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
                active
                  ? "border-emerald-500 bg-emerald-50/30"
                  : "border-surface-200 hover:border-surface-200 hover:bg-background-100/40"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconBg} ${iconColor}`}
              >
                <Icon size={18} />
              </span>

              <span className="min-w-0">
                <span className="text-brand-900 block truncate text-sm font-semibold">
                  {label}
                </span>
                <span className="text-surface-600 mt-0.5 line-clamp-2 block text-[11px]">
                  {description}
                </span>
              </span>

              {active && (
                <span className="bg-primary-500 absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full text-white">
                  <FiCheck size={10} strokeWidth={3} />
                </span>
              )}
            </button>
          );
        },
      )}
    </div>
  );
};

export default ExportReportStatusCards;
