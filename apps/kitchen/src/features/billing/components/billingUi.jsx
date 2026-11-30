import { X } from "lucide-react";
import { EMPTY_OBJECT } from "@/constants/defaults.js";
import { idOf } from "./billingUiHelpers.js";

export function Page({ title, action, children }) {
  return (
    <main className="bg-background-50 text-brand-900 min-h-full space-y-5 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <p className="text-primary-600 text-xs font-semibold tracking-[.22em] uppercase">
            Billing
          </p>
          <h1 className="mt-1 text-2xl font-bold">{title}</h1>
        </div>
        {action}
      </div>
      {children}
    </main>
  );
}
export function Notice({ text, onClose }) {
  return text ? (
    <div className="flex items-center justify-between rounded-lg border border-red-500/30 bg-rose-600/10 p-3 text-sm text-rose-600">
      {text}
      <button onClick={onClose} title="Dismiss" className="cursor-pointer">
        <X size={16} />
      </button>
    </div>
  ) : null;
}
export function Card({ title, value, detail, icon = "•" }) {
  return (
    <div className="border-surface-200 rounded-xl border bg-white p-4">
      <div className="flex items-start justify-between">
        <span className="bg-primary-500/15 text-primary-600 grid h-8 w-8 place-items-center rounded-lg">
          {icon}
        </span>
        <span className="text-right">
          <b className="block text-lg">{value}</b>
          <small className="text-[11px] text-slate-500">
            {detail || title}
          </small>
        </span>
      </div>
    </div>
  );
}
export function Panel({ title, children, onClose }) {
  return (
    <aside className="border-surface-200 rounded-xl border bg-white p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {onClose && (
          <button onClick={onClose} title="Close" className="cursor-pointer">
            <X size={16} />
          </button>
        )}
      </div>
      {children}
    </aside>
  );
}
export function Table({ columns, rows, onRow, empty = "No records found." }) {
  return (
    <div className="border-surface-200 bg-background-100/60 overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[760px] text-left text-xs">
        <thead className="text-[10px] tracking-wide text-slate-500 uppercase">
          <tr>
            {columns.map((column) => (
              <th className="p-3" key={column.key}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={idOf(row) || index}
              onClick={() => onRow?.(row)}
              className={`border-surface-200 border-t ${onRow ? "hover:bg-background-100/50 cursor-pointer" : ""}`}
            >
              {columns.map((column) => (
                <td className="p-3" key={column.key}>
                  {column.render
                    ? column.render(row, index)
                    : (row[column.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="p-12 text-center text-sm text-slate-500">{empty}</p>
      )}
    </div>
  );
}
export function Tabs({ values, current, onChange, labels = EMPTY_OBJECT }) {
  return (
    <div className="border-surface-200 flex gap-1 overflow-x-auto border-b">
      {values.map((value) => (
        <button
          className={`cursor-pointer border-b-2 px-3 py-3 text-xs whitespace-nowrap ${current === value ? "text-primary-600 border-emerald-400" : "border-transparent text-slate-500"}`}
          onClick={() => onChange(value)}
          key={value}
        >
          {labels[value] || value}
        </button>
      ))}
    </div>
  );
}
