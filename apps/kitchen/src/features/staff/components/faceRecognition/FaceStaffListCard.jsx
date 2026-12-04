import {
  ChevronLeft as FiChevronLeft,
  ChevronRight as FiChevronRight,
} from "lucide-react";
import { useMemo } from "react";
import StatusBadge from "@/components/ui/StatusBadge.jsx";
import Table from "@/components/ui/Table.jsx";
import FaceAvatar from "./FaceAvatar.jsx";
import FaceRowMenu from "./FaceRowMenu.jsx";
import { fieldCls, registerBtn, updateBtn } from "../../utils/faceUtils.js";

const arrow =
  "rounded-md border border-surface-200 p-1.5 text-surface-600 transition hover:bg-white hover:text-brand-900 disabled:cursor-not-allowed disabled:opacity-40";
const pageList = (page, total) => {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set(
    [1, 2, 3, total, page - 1, page, page + 1].filter(
      (n) => n >= 1 && n <= total,
    ),
  );
  const sorted = [...set].toSorted((a, b) => a - b);
  return sorted.flatMap((n, idx) =>
    idx && n - sorted[idx - 1] > 1 ? [{ type: "gap", value: "…" }, n] : [n],
  );
};

const FaceStaffListCard = ({
  sectionRef,
  rows,
  pagination,
  page,
  limit,
  loading,
  selectedId,
  onPageChange,
  onLimitChange,
  onSelect,
  onView,
  onDelete,
}) => {
  const columns = useMemo(
    () => [
      { key: "no", label: "#", render: (row) => row.no },
      {
        key: "photo",
        label: "Photo",
        render: (row) => <FaceAvatar src={row.photoUrl} name={row.name} />,
      },
      {
        key: "name",
        label: "Name",
        render: (row) => (
          <span className="text-brand-900 font-medium">{row.name}</span>
        ),
      },
      { key: "staffId", label: "Staff ID", render: (row) => row.staffId },
      {
        key: "department",
        label: "Department",
        render: (row) => row.department,
      },
      {
        key: "designation",
        label: "Designation",
        render: (row) => row.designation,
      },
      {
        key: "faceStatus",
        label: "Face Status",
        render: (row) => <StatusBadge status={row.faceStatus} />,
      },
      {
        key: "actions",
        label: "Actions",
        render: (row) => (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onSelect(row)}
              aria-pressed={selectedId === row._id}
              aria-label={`${row.action === "UPDATE" ? "Update" : "Register"} face for ${row.name}`}
              className={row.action === "UPDATE" ? updateBtn : registerBtn}
            >
              {row.action === "UPDATE" ? "Update" : "Register"}
            </button>
            <FaceRowMenu
              row={row}
              onSelect={onSelect}
              onView={onView}
              onDelete={onDelete}
            />
          </div>
        ),
      },
    ],
    [onSelect, onView, onDelete, selectedId],
  );

  const from = pagination.total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, pagination.total);

  return (
    <section
      ref={sectionRef}
      aria-label="Staff list"
      className="border-surface-200 rounded-lg border"
    >
      <div className="px-4 py-3">
        <h2 className="text-brand-900 text-sm font-semibold">
          Staff List ({pagination.total})
        </h2>
      </div>

      <div
        className={
          loading ? "opacity-60 transition-opacity" : "transition-opacity"
        }
      >
        <Table
          columns={columns}
          data={rows}
          minWidthClass="min-w-[760px]"
          emptyMessage={
            loading ? "Loading staff..." : "No staff match these filters."
          }
        />
      </div>

      <div className="text-surface-600 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
        <label className="flex items-center gap-2">
          Show
          <select
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            aria-label="Rows per page"
            className={`${fieldCls} w-auto py-1.5`}
          >
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <span>
          {from}–{to} of {pagination.total}
        </span>

        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(page - 1, 1))}
            disabled={page <= 1}
            aria-label="Previous page"
            className={arrow}
          >
            <FiChevronLeft size={14} />
          </button>
          {pageList(page, pagination.totalPages).map((n) =>
            n && n.type === "gap" ? (
              <span key={`gap-${page}-${n.value}`} className="px-1.5">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => onPageChange(n)}
                aria-current={n === page ? "page" : undefined}
                className={`min-w-[28px] rounded-md border px-2 py-1 text-[11px] transition ${n === page ? "bg-primary-500 border-emerald-600 text-white" : "border-surface-200 text-surface-600 hover:bg-white"}`}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() =>
              onPageChange(Math.min(page + 1, pagination.totalPages))
            }
            disabled={page >= pagination.totalPages}
            aria-label="Next page"
            className={arrow}
          >
            <FiChevronRight size={14} />
          </button>
        </nav>
      </div>
    </section>
  );
};

export default FaceStaffListCard;
