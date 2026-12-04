import { Download as FiDownload } from "lucide-react";
import { useState } from "react";
import ActionButton from "@/components/ui/button/ActionButton.jsx";
import Modal from "@/components/ui/Modal.jsx";
import { ShiftDot } from "./ShiftBadges.jsx";
import {
  api,
  inputCls,
  labelCls,
  localToday,
  query,
  request,
} from "../../utils/shiftscheduleUtils.jsx";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const HEADERS = [
  "Shift",
  "Scheduled",
  "Present",
  "Late",
  "Absent",
  "On leave",
  "Attendance %",
  "On time %",
  "Hours worked",
  "Avg per shift",
];

const toCsv = (rows) => {
  const cells = rows.map((r) => [
    r.shift.name,
    r.scheduled,
    r.present,
    r.late,
    r.absent,
    r.onLeave,
    r.attendanceRate,
    r.punctualityRate,
    r.workLabel,
    r.avgWorkLabel,
  ]);
  return [HEADERS, ...cells]
    .map((line) =>
      line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");
};

const ShiftReportsModal = ({ onClose }) => {
  const today = localToday();
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`);
  const [to, setTo] = useState(today);
  const [departmentId, setDepartmentId] = useState("");
  const { data: departments } = useAsyncData(async (signal) => {
    const res = await request("/staffManagement/departments", { signal });
    return res.data || [];
  }, []);

  const {
    data: report,
    loading,
    error,
  } = useAsyncData(
    async (signal) => {
      if (!from || !to || to < from) throw new Error("Invalid date range");
      const res = await api(
        `/reports?${query({ from, to, department_id: departmentId })}`,
        { signal },
      );
      return res.data;
    },
    [from, to, departmentId],
  );

  const download = () => {
    const blob = new Blob([toCsv(report.rows)], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `shift-report-${from}-to-${to}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Shift Reports"
      maxWidth="max-w-5xl"
      footer={
        <>
          <ActionButton
            variant="outline"
            icon={<FiDownload size={13} />}
            onClick={download}
            disabled={!report?.rows.length}
          >
            Download CSV
          </ActionButton>
          <ActionButton variant="outline" onClick={onClose}>
            Close
          </ActionButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1.5">
            <span className={labelCls}>From</span>
            <input
              aria-label="Report from"
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
              className={`${inputCls} w-auto`}
            />
          </label>
          <label className="space-y-1.5">
            <span className={labelCls}>To</span>
            <input
              aria-label="Report to"
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
              className={`${inputCls} w-auto`}
            />
          </label>
          <label className="space-y-1.5">
            <span className={labelCls}>Department</span>
            <select
              aria-label="Report department"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className={`${inputCls} w-auto`}
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-rose-50 px-3 py-2 text-xs text-red-200"
          >
            {error}
          </p>
        )}

        <div
          className={`border-surface-200 overflow-x-auto rounded-lg border ${loading ? "opacity-60" : ""}`}
        >
          <table
            className="w-full min-w-[820px] text-left text-xs"
            aria-label="Shift report"
          >
            <thead>
              <tr className="border-surface-200 text-surface-600 border-b text-[11px] uppercase">
                {HEADERS.map((h) => (
                  <th
                    key={h}
                    className="px-3 py-2.5 text-center first:text-left"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(report?.rows || []).map((row) => (
                <tr
                  key={row.shift._id}
                  className="border-surface-200/70 text-surface-600 border-b text-center"
                >
                  <td className="text-brand-900 px-3 py-2.5 text-left font-medium">
                    <span className="inline-flex items-center gap-2">
                      <ShiftDot color={row.shift.color} />
                      {row.shift.name}
                    </span>
                  </td>
                  <td>{row.scheduled}</td>
                  <td className="text-primary-600">{row.present}</td>
                  <td className="text-primary-600">{row.late}</td>
                  <td className="text-rose-600">{row.absent}</td>
                  <td>{row.onLeave}</td>
                  <td>{row.attendanceRate}%</td>
                  <td>{row.punctualityRate}%</td>
                  <td>{row.workLabel}</td>
                  <td>{row.avgWorkLabel}</td>
                </tr>
              ))}
              {report && report.rows.length === 0 && (
                <tr>
                  <td
                    colSpan={HEADERS.length}
                    className="text-surface-600 px-3 py-8 text-center"
                  >
                    No shifts in this period.
                  </td>
                </tr>
              )}
              {!report && (
                <tr>
                  <td
                    colSpan={HEADERS.length}
                    className="text-surface-600 px-3 py-8 text-center"
                  >
                    {loading ? "Loading report..." : "No data."}
                  </td>
                </tr>
              )}
            </tbody>
            {report && report.rows.length > 0 && (
              <tfoot>
                <tr className="text-brand-900 text-center font-medium">
                  <td className="px-3 py-2.5 text-left">Total</td>
                  <td>{report.totals.scheduled}</td>
                  <td>{report.totals.present}</td>
                  <td>{report.totals.late}</td>
                  <td>{report.totals.absent}</td>
                  <td>{report.totals.onLeave}</td>
                  <td colSpan={4} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </Modal>
  );
};

export default ShiftReportsModal;
