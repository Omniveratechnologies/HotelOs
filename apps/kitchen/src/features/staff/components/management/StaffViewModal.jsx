import { Pencil as FiEdit2 } from "lucide-react";
import Modal from "@/components/ui/Modal.jsx";
import API_BASE_URL from "@/config/api.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const dateText = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
};

const label = (value) =>
  value
    ? String(value)
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/^\w/, (c) => c.toUpperCase())
    : "-";

const Field = ({ title, children }) => (
  <div className="min-w-0">
    <p className="text-surface-600 text-[10px] tracking-wide uppercase">
      {title}
    </p>
    <p className="text-surface-600 mt-0.5 text-xs break-words">
      {children || "-"}
    </p>
  </div>
);

const Pill = ({ tone, children }) => (
  <span
    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
      tone === "good"
        ? "bg-primary-500/15 text-primary-600"
        : "bg-background-100/60 text-surface-600"
    }`}
  >
    {children}
  </span>
);

const StaffViewModal = ({ open, staffId, onClose, onEdit }) => {
  // Key changes when modal opens/closes or staffId changes, triggering remount
  const formKey = open && staffId ? staffId : "closed";

  const {
    data: staff,
    loading,
    error,
    refresh,
  } = useAsyncData(
    async (signal) => {
      if (!open || !staffId) throw new Error("Not open");
      const res = await fetch(`${API_BASE_URL}/v1/staffManagement/${staffId}`, {
        credentials: "include",
        signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false)
        throw new Error(json.message || "Could not load this staff member.");
      return json.data;
    },
    [open, staffId],
  );

  const initials = (staff?.name || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <Modal
      key={formKey}
      open={open}
      onClose={onClose}
      title="Staff Details"
      maxWidth="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="border-surface-200 text-surface-600 hover:bg-background-100 rounded-lg border px-3 py-2 text-xs"
          >
            Close
          </button>
          {onEdit && staff && (
            <button
              type="button"
              onClick={() => onEdit(staff._id)}
              className="bg-primary-500 hover:bg-primary-500 flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-white"
            >
              <FiEdit2 size={12} /> Edit
            </button>
          )}
        </>
      }
    >
      {loading && (
        <p className="text-surface-600 py-10 text-center text-xs">Loading...</p>
      )}

      {error && !loading && (
        <div className="py-8 text-center">
          <p className="text-xs text-rose-600">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="border-surface-200 text-surface-600 hover:bg-background-100 mt-3 rounded-lg border px-3 py-1.5 text-xs"
          >
            Retry
          </button>
        </div>
      )}

      {staff && !loading && (
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            {staff.photoUrl && !photoFailed ? (
              <img
                src={staff.photoUrl}
                alt={staff.name}
                onError={() => setPhotoFailed(true)}
                className="border-surface-200 h-16 w-16 shrink-0 rounded-full border object-cover"
              />
            ) : (
              <div className="bg-primary-500/10 text-primary-600 flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-lg font-semibold">
                {initials}
              </div>
            )}

            <div className="min-w-0">
              <h3 className="text-brand-900 truncate text-sm font-semibold">
                {staff.name}
              </h3>
              <p className="text-surface-600 text-xs">{staff.staffCode}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Pill tone={staff.status === "ACTIVE" ? "good" : "muted"}>
                  {label(staff.status)}
                </Pill>
                <Pill
                  tone={staff.faceStatus === "REGISTERED" ? "good" : "muted"}
                >
                  {staff.faceStatus === "REGISTERED"
                    ? "Face registered"
                    : "Face not registered"}
                </Pill>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <Field title="Phone">{staff.phone}</Field>
            <Field title="Email">{staff.email}</Field>
            <Field title="Department">{staff.department}</Field>
            <Field title="Designation">{staff.designation}</Field>
            <Field title="Employment type">{label(staff.employmentType)}</Field>
            <Field title="Joined on">{dateText(staff.joinedOn)}</Field>
            <Field title="Date of birth">{dateText(staff.dob)}</Field>
            <Field title="Address">{staff.address}</Field>
          </div>

          {staff.notes && <Field title="Notes">{staff.notes}</Field>}
        </div>
      )}
    </Modal>
  );
};

export default StaffViewModal;
