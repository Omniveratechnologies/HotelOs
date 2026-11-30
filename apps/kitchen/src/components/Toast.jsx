import { useEffect } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

/** Light-themed toast compatible with the existing kitchen `toast` state shape. */
const Toast = ({ toast, onClose, duration = 4000 }) => {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;

  const isError = toast.type === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role="status"
      className={`fixed right-5 bottom-5 z-[70] flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-xs shadow-lg ${
        isError
          ? "border-rose-200 bg-rose-50 text-rose-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p className="flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="opacity-70 hover:opacity-100"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
};

export default Toast;
