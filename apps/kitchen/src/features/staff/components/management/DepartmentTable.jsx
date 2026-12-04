import { MoreVertical as FiMoreVertical } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Table from "@/components/ui/Table";
import Pagination from "@/components/ui/Pagination";
import StatusBadge from "@/components/ui/StatusBadge";
import ViewButton from "@/components/ui/button/ViewButton";
import EditButton from "@/components/ui/button/EditButton";
import DepartmentIcon from "./DepartmentIcon.jsx";
import { departmentKey } from "../../utils/departmentOptions.js";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const EMPTY_PAGINATION = { page: 1, limit: 10, total: 0, totalPages: 1 };
const RowMenu = ({ department, onToggleStatus, onDelete }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target))
        setOpen(false);
    };
    const onEscape = (event) => event.key === "Escape" && setOpen(false);

    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEscape);

    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const item =
    "block w-full px-4 py-2.5 text-left text-xs transition hover:bg-background-100";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More actions for ${department.name}`}
        className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-2 transition"
      >
        <FiMoreVertical size={15} />
      </button>

      {open && (
        <div
          role="menu"
          className="border-surface-200 absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-lg border bg-white text-left shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onToggleStatus?.(department);
            }}
            className={`${item} text-surface-600 hover:text-brand-900`}
          >
            {department.isActive ? "Deactivate" : "Activate"}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDelete?.(department);
            }}
            className={`${item} text-rose-600 hover:text-rose-600`}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
};

const DepartmentTable = ({
  departments = EMPTY_ARRAY,
  loading = false,
  error = "",
  onRetry,
  pagination = EMPTY_PAGINATION,
  onPageChange,
  hasActiveFilters = false,
  selectedKey = "",
  onView,
  onEdit,
  onToggleStatus,
  onDelete,
}) => {
  const { page, limit, total, totalPages } = {
    ...EMPTY_PAGINATION,
    ...pagination,
  };
  const from = total === 0 ? 0 : (page - 1) * limit + 1;

  const columns = [
    {
      key: "serialNumber",
      label: "#",
      render: (_row, index) => from + index,
    },
    {
      key: "name",
      label: "Department Name",
      render: (department) => {
        const selected =
          selectedKey && selectedKey === departmentKey(department);

        return (
          <button
            type="button"
            onClick={() => onView?.(department)}
            aria-current={selected ? "true" : undefined}
            className="flex items-center gap-3 text-left"
          >
            <DepartmentIcon icon={department.icon} color={department.color} />
            <span
              className={`font-medium ${selected ? "text-primary-600" : "text-surface-600"}`}
            >
              {department.name}
            </span>
          </button>
        );
      },
    },
    {
      key: "code",
      label: "Department Code",
      render: (department) => department.code || "-",
    },
    {
      key: "staffCount",
      label: "Staff Count",
      render: (department) => department.staffCount ?? 0,
    },
    {
      key: "status",
      label: "Status",
      render: (department) => <StatusBadge status={department.status} />,
    },
    {
      key: "description",
      label: "Description",
      render: (department) => (
        <p
          title={department.description}
          className="text-surface-600 mx-auto max-w-[220px] truncate text-left"
        >
          {department.description || "-"}
        </p>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (department) => (
        <div className="flex items-center justify-center gap-1">
          <ViewButton onClick={() => onView?.(department)} />
          <EditButton onClick={() => onEdit?.(department)} />
          <RowMenu
            department={department}
            onToggleStatus={onToggleStatus}
            onDelete={onDelete}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="px-4 py-4">
        <h2 className="text-brand-900 text-sm font-semibold">
          Departments ({total})
        </h2>
        <p className="text-surface-600 mt-1 text-[11px]">
          Click a department to see its details
        </p>
      </div>

      {error ? (
        <div className="px-4 py-12 text-center">
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="border-surface-200 text-surface-600 hover:bg-background-100 mt-3 rounded-lg border px-3 py-1.5 text-xs"
            >
              Retry
            </button>
          )}
        </div>
      ) : loading && departments.length === 0 ? (
        <div className="text-surface-600 px-4 py-12 text-center text-sm">
          Loading departments...
        </div>
      ) : (
        <div
          className={
            loading ? "opacity-60 transition-opacity" : "transition-opacity"
          }
        >
          <Table
            columns={columns}
            data={departments}
            minWidthClass="min-w-[760px]"
            emptyMessage={
              hasActiveFilters
                ? "No departments match your search or filter."
                : "No departments yet. Add the first one."
            }
          />
        </div>
      )}

      <div className="border-surface-200 border-t px-3 py-1">
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
          totalItems={total}
          pageSize={limit}
          itemLabel="departments"
        />
      </div>
    </div>
  );
};

export default DepartmentTable;
