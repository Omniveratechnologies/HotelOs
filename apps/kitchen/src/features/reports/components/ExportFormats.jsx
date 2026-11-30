import {
  Check as FiCheck,
  ChevronDown as FiChevronDown,
  Download as FiDownload,
  Printer as FiPrinter,
  Settings as FiSettings,
} from "lucide-react";
import { useId, useState } from "react";
import ActionButton from "@/components/ui/button/ActionButton.jsx";
import { EXPORT_FORMATS } from "../utils/exportReport.constants.js";

const ExportFormats = ({
  format,
  onFormatChange,
  includePhotos,
  onIncludePhotosChange,
  onGenerate,
  generating = false,
  disabled = false,
  advancedOptions = null,
}) => {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const panelId = useId();
  const isPrint = format === "PRINT";

  return (
    <section className="border-surface-200 bg-background-50 rounded-xl border p-4">
      <div className="mb-4 flex items-center gap-2">
        <FiDownload size={15} className="text-surface-600" />
        <h3 className="text-brand-900 text-sm font-semibold">Export Format</h3>
      </div>

      <div
        role="radiogroup"
        aria-label="Export format"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {EXPORT_FORMATS.map(({ value, label, hint, icon: Icon, iconColor }) => {
          const active = format === value;

          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onFormatChange(value)}
              className={`relative flex flex-col items-center gap-1.5 rounded-lg border px-3 py-4 text-center transition focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
                active
                  ? "border-emerald-500 bg-emerald-50/30"
                  : "border-surface-200 hover:border-surface-200 hover:bg-background-100/40"
              }`}
            >
              <span
                className={`absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full border ${
                  active
                    ? "bg-primary-500 border-emerald-500 text-white"
                    : "border-surface-200"
                }`}
              >
                {active && <FiCheck size={10} strokeWidth={3} />}
              </span>

              <Icon size={26} className={iconColor} />
              <span className="text-brand-900 text-xs font-semibold">
                {label}
              </span>
              <span className="text-surface-600 text-[10px]">{hint}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={includePhotos}
          aria-label="Include staff photos in report"
          onClick={() => onIncludePhotosChange(!includePhotos)}
          className={`relative h-5 w-9 shrink-0 rounded-full transition focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
            includePhotos ? "bg-primary-500" : "bg-background-100"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
              includePhotos ? "translate-x-4" : ""
            }`}
          />
        </button>
        <span className="text-surface-600 text-xs">
          Include staff photos in report
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          aria-expanded={advancedOpen}
          aria-controls={panelId}
          onClick={() => setAdvancedOpen((open) => !open)}
          className="border-surface-200 text-surface-600 hover:bg-background-100 flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs transition sm:max-w-60"
        >
          <span className="flex items-center gap-2">
            <FiSettings size={14} />
            Advanced Options
          </span>
          <FiChevronDown
            size={14}
            className={`transition-transform ${advancedOpen ? "rotate-180" : ""}`}
          />
        </button>

        <ActionButton
          icon={isPrint ? <FiPrinter size={14} /> : <FiDownload size={14} />}
          onClick={onGenerate}
          disabled={disabled || generating}
          className="py-2.5 sm:min-w-44"
        >
          {generating
            ? "Generating..."
            : isPrint
              ? "Open Print View"
              : "Generate Report"}
        </ActionButton>
      </div>

      {advancedOpen && (
        <div
          id={panelId}
          className="border-surface-200 text-surface-600 mt-3 rounded-lg border p-3 text-xs"
        >
          {advancedOptions || "No advanced options available yet."}
        </div>
      )}
    </section>
  );
};

export default ExportFormats;
