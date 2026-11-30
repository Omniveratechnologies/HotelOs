import { RotateCcw as FiRotateCcw } from "lucide-react";
const ResetButton = ({ onClick, label = "Reset", disabled = false }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="border-surface-200 text-surface-600 hover:bg-background-100 hover:text-brand-900 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40"
    >
      <FiRotateCcw size={13} />
      {label}
    </button>
  );
};

export default ResetButton;
