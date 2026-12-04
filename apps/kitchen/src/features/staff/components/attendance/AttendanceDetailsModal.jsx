import Modal from "@/components/ui/Modal.jsx";
import ActionButton from "@/components/ui/button/ActionButton.jsx";
import StatusBadge from "@/components/ui/StatusBadge.jsx";
import Avatar from "@/components/ui/Avatar.jsx";
import { fetchAttendanceDetail } from "../../services/attendanceApi.js";
import { formatDate, formatTime } from "../../utils/attendanceFormat.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const FIELD_LABELS = {
  status: "Status",
  checkInAt: "Check In",
  checkOutAt: "Check Out",
  remarks: "Remarks",
};

const showValue = (field, value) => {
  if (value === null || value === undefined || value === "") return "-";
  return field === "checkInAt" || field === "checkOutAt"
    ? formatTime(value)
    : String(value);
};

const Item = ({ label, children }) => (
  <div>
    <dt className="text-surface-600 text-[11px]">{label}</dt>
    <dd className="text-surface-600 mt-0.5 text-xs">{children}</dd>
  </div>
);
const AttendanceDetailsModal = ({ open, record, onClose, onCorrect }) => {
  const { data: detail, error } = useAsyncData(async () => {
    if (!open || !record) throw new Error("Not open");
    const res = await fetchAttendanceDetail(record._id);
    return res;
  }, [open, record]);

  if (!record) return null;

  const row = detail || record;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Attendance details"
      maxWidth="max-w-xl"
      footer={
        <div className="flex justify-end gap-2">
          <ActionButton variant="outline" onClick={onClose}>
            Close
          </ActionButton>
          <ActionButton onClick={() => onCorrect?.(row)}>
            Correct attendance
          </ActionButton>
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <Avatar src={row.staff.photoUrl} name={row.staff.name} size={44} />
        <div>
          <p className="text-brand-900 text-sm font-semibold">
            {row.staff.name}
          </p>
          <p className="text-surface-600 text-xs">
            {row.staff.staffCode} ·{" "}
            {[row.department?.name, row.designation?.name]
              .filter(Boolean)
              .join(" · ") || "-"}
          </p>
        </div>
        <div className="ml-auto">
          <StatusBadge status={row.status} />
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Item label="Date">{formatDate(row.date)}</Item>
        <Item label="Shift">
          {row.shift
            ? `${row.shift.name} (${row.shift.startTime} - ${row.shift.endTime})`
            : "-"}
        </Item>
        <Item label="Working hours">{row.workingHours}</Item>
        <Item label="Check in">{formatTime(row.checkInAt)}</Item>
        <Item label="Check out">{formatTime(row.checkOutAt)}</Item>
        <Item label="Source">
          {row.source === "face"
            ? "Face kiosk"
            : row.source === "manual"
              ? "Manual"
              : "System"}
        </Item>
        {row.confidence !== null && row.confidence !== undefined && (
          <Item label="Face match">{Math.round(row.confidence * 100)}%</Item>
        )}
        {row.remarks && <Item label="Remarks">{row.remarks}</Item>}
      </dl>

      <h3 className="text-brand-900 mt-6 text-xs font-semibold">
        Correction history
      </h3>

      {error ? (
        <p role="alert" className="mt-2 text-xs text-rose-600">
          {error}
        </p>
      ) : !detail ? (
        <p className="text-surface-600 mt-2 text-xs">Loading...</p>
      ) : detail.history.length === 0 ? (
        <p className="text-surface-600 mt-2 text-xs">
          This record was never changed by hand.
        </p>
      ) : (
        <ul className="mt-2 space-y-3">
          {detail.history.map((entry) => (
            <li
              key={entry._id}
              className="border-surface-200 rounded-lg border p-3 text-xs"
            >
              <p className="text-surface-600">
                <span className="font-medium">
                  {entry.action === "CREATE" ? "Added manually" : "Corrected"}
                </span>
                {entry.changedByName ? ` by ${entry.changedByName}` : ""} ·{" "}
                <span className="text-surface-600">
                  {formatDate(String(entry.createdAt).slice(0, 10))}{" "}
                  {formatTime(entry.createdAt)}
                </span>
              </p>
              <p className="text-surface-600 mt-1">Reason: {entry.reason}</p>
              <ul className="text-surface-600 mt-1 space-y-0.5">
                {entry.changes.map((change) => (
                  <li key={change.field}>
                    {FIELD_LABELS[change.field] || change.field}:{" "}
                    {showValue(change.field, change.from)} &rarr;{" "}
                    {showValue(change.field, change.to)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
};

export default AttendanceDetailsModal;
