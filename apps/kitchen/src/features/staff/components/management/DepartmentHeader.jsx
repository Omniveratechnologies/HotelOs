import { RefreshCw as FiRefreshCw, Search as FiSearch } from "lucide-react";
import Filters from "@/components/ui/Filters";

const STATUS_FILTER = [
  {
    name: "status",
    options: [
      { label: "All Status", value: "ALL" },
      { label: "Active", value: "ACTIVE" },
      { label: "Inactive", value: "INACTIVE" },
    ],
  },
];

const DepartmentHeader = ({
  searchTerm = "",
  onSearchChange,
  status = "",
  onStatusChange,
  onReset,
}) => (
  <div className="border-surface-200 flex flex-col gap-3 border-b p-4 xl:flex-row xl:items-center">
    <div className="relative min-w-0 flex-1">
      <FiSearch
        size={15}
        className="text-surface-600 absolute top-1/2 left-3 -translate-y-1/2"
      />

      <input
        type="search"
        value={searchTerm}
        onChange={(event) => onSearchChange?.(event.target.value)}
        placeholder="Search department by name or description..."
        aria-label="Search departments"
        className="border-surface-200 bg-background-50 text-surface-600 placeholder:text-surface-600 w-full rounded-lg border py-2.5 pr-3 pl-9 text-xs outline-none focus:border-emerald-600"
      />
    </div>

    <Filters
      filters={STATUS_FILTER}
      values={{ status: status || "ALL" }}
      onChange={(_name, value) =>
        onStatusChange?.(value === "ALL" ? "" : value)
      }
    />

    <button
      type="button"
      onClick={onReset}
      className="border-surface-200 text-surface-600 hover:bg-background-100 flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs transition"
    >
      <FiRefreshCw size={13} />
      Reset
    </button>
  </div>
);

export default DepartmentHeader;
