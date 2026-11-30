import { Pencil as FiEdit2, Users as FiUsers, X as FiX } from "lucide-react";
import { useState } from "react";
import StatusBadge from "@/components/ui/StatusBadge";
import DepartmentIcon from "./DepartmentIcon.jsx";

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "NA";

const PersonAvatar = ({ src, name }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="bg-primary-500/10 text-primary-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-9 w-9 shrink-0 rounded-full object-cover"
    />
  );
};

const CountBox = ({ label, value, tone }) => (
  <div className={`rounded-lg border p-3 text-center ${tone}`}>
    <p className="text-brand-900 text-lg font-semibold">{value}</p>
    <p className="text-surface-600 mt-0.5 text-[11px]">{label}</p>
  </div>
);

const StaffRow = ({ member, right }) => (
  <li className="flex items-center gap-3 py-2.5">
    <PersonAvatar src={member.photoUrl} name={member.name} />
    <div className="min-w-0 flex-1">
      <p className="text-surface-600 truncate text-xs font-medium">
        {member.name}
      </p>
      <p className="text-surface-600 truncate text-[11px]">
        {member.designation || member.staffCode}
      </p>
    </div>
    {right}
  </li>
);

const TABS = ["overview", "designations", "staff"];

const DepartmentDetails = ({
  summary,
  loading = false,
  error = "",
  tab = "overview",
  onTabChange,
  designations,
  staff,
  onEdit,
  onManageStaff,
  onViewAll,
  onClose,
}) => {
  if (error) {
    return (
      <div className="p-5 text-center">
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="border-surface-200 text-surface-600 hover:bg-background-100 mt-3 rounded-lg border px-3 py-1.5 text-xs"
          >
            Close
          </button>
        )}
      </div>
    );
  }

  if (loading || !summary) {
    return (
      <p className="text-surface-600 p-8 text-center text-sm">
        Loading department...
      </p>
    );
  }

  const { department, counts, designationCount, recentStaff } = summary;

  const tabLabel = {
    overview: "Overview",
    designations: `Designations (${designationCount})`,
    staff: `Staff (${counts.total})`,
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="text-brand-900 text-sm font-semibold">
          {department.name}
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-1 transition"
          >
            <FiX size={16} />
          </button>
        )}
      </div>

      <div className="px-5 pt-4">
        <div className="flex items-center gap-3">
          <DepartmentIcon
            icon={department.icon}
            color={department.color}
            size={22}
            boxClass="h-12 w-12"
          />
          <div>
            <p className="text-brand-900 text-sm font-semibold">
              {department.name}
            </p>
            <div className="mt-1">
              <StatusBadge status={department.status} />
            </div>
          </div>
        </div>

        <p className="text-surface-600 mt-3 text-xs leading-relaxed">
          {department.description || "No description added."}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="border-surface-200 rounded-lg border p-3">
            <p className="text-surface-600 text-[11px]">Department Code</p>
            <p className="text-brand-900 mt-0.5 text-sm font-semibold">
              {department.code || "-"}
            </p>
          </div>
          <div className="border-surface-200 rounded-lg border p-3">
            <p className="text-surface-600 text-[11px]">Total Staff</p>
            <p className="text-brand-900 mt-0.5 text-sm font-semibold">
              {counts.total}
            </p>
          </div>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Department sections"
        className="border-surface-200 mt-4 flex border-b px-5"
      >
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`dept-tab-${key}`}
            aria-selected={tab === key}
            aria-controls="dept-tab-panel"
            onClick={() => onTabChange?.(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-[11px] transition ${
              tab === key
                ? "text-primary-600 border-emerald-500"
                : "text-surface-600 hover:text-surface-600 border-transparent"
            }`}
          >
            {tabLabel[key]}
          </button>
        ))}
      </div>

      <div
        id="dept-tab-panel"
        role="tabpanel"
        aria-labelledby={`dept-tab-${tab}`}
        className="px-5 py-4"
      >
        {tab === "overview" && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <CountBox
                label="Active Staff"
                value={counts.active}
                tone="border-emerald-500/30 bg-primary-500/5"
              />
              <CountBox
                label="On Leave"
                value={counts.onLeave}
                tone="border-orange-500/30 bg-orange-500/5"
              />
              <CountBox
                label="Inactive Staff"
                value={counts.inactive}
                tone="border-red-500/30 bg-rose-600/5"
              />
            </div>

            <div className="mt-5 flex items-center justify-between">
              <h3 className="text-brand-900 text-xs font-semibold">
                Recent Staff in this Department
              </h3>
              <button
                type="button"
                onClick={onViewAll}
                className="text-primary-600 hover:text-primary-600 text-[11px]"
              >
                View All →
              </button>
            </div>

            {recentStaff.length === 0 ? (
              <p className="text-surface-600 py-6 text-center text-xs">
                No staff in this department yet.
              </p>
            ) : (
              <ul className="mt-1 divide-y divide-gray-800">
                {recentStaff.map((member) => (
                  <StaffRow key={member._id} member={member} />
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "designations" &&
          (designations?.loading ? (
            <p className="text-surface-600 py-6 text-center text-xs">
              Loading designations...
            </p>
          ) : designations?.error ? (
            <p role="alert" className="py-6 text-center text-xs text-rose-600">
              {designations.error}
            </p>
          ) : designations?.items?.length ? (
            <ul className="divide-y divide-gray-800">
              {designations.items.map((item) => (
                <li
                  key={item._id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <span className="text-surface-600">{item.name}</span>
                  <span className="text-surface-600 flex items-center gap-1">
                    <FiUsers size={12} />
                    {item.staffCount}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-surface-600 py-6 text-center text-xs">
              No designations in this department.
            </p>
          ))}

        {tab === "staff" &&
          (staff?.loading ? (
            <p className="text-surface-600 py-6 text-center text-xs">
              Loading staff...
            </p>
          ) : staff?.error ? (
            <p role="alert" className="py-6 text-center text-xs text-rose-600">
              {staff.error}
            </p>
          ) : staff?.items?.length ? (
            <ul className="divide-y divide-gray-800">
              {staff.items.map((member) => (
                <StaffRow
                  key={member._id}
                  member={{
                    ...member,
                    designation: member.designation || member.staffCode,
                  }}
                  right={<StatusBadge status={member.status} />}
                />
              ))}
            </ul>
          ) : (
            <p className="text-surface-600 py-6 text-center text-xs">
              No staff in this department yet.
            </p>
          ))}
      </div>

      <div className="border-surface-200 grid grid-cols-2 gap-3 border-t p-4">
        <button
          type="button"
          onClick={() => onEdit?.(department)}
          className="border-surface-200 text-surface-600 hover:bg-background-100 flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs transition"
        >
          <FiEdit2 size={13} />
          Edit Department
        </button>
        <button
          type="button"
          onClick={onManageStaff}
          className="bg-primary-500 text-brand-900 hover:bg-primary-500 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition"
        >
          <FiUsers size={13} />
          Manage Staff
        </button>
      </div>
    </div>
  );
};

export default DepartmentDetails;
