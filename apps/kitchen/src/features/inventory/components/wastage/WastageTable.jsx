import { useCallback, useEffect, useState } from "react";
import Table from "@/components/ui/Table.jsx";
import Tabs from "@/components/ui/Tabs.jsx";
import ExpiryAlertsTable from "./ExpiryAlertsTable.jsx";
import BatchManagementTable from "./BatchManagementTable.jsx";
import Pagination from "@/components/ui/Pagination.jsx";
import SearchBar from "@/components/ui/SearchBar.jsx";
import Filters from "@/components/ui/Filters.jsx";
import EditButton from "@/components/ui/button/EditButton.jsx";
import DeleteButton from "@/components/ui/button/DeleteButton.jsx";
import API_BASE_URL from "@/config/api.js";
import { useAsyncData } from "@/hooks/useAsyncData.js";

const REASON_BADGE_COLOR = {
  EXPIRED: "text-rose-600",
  SPOILED: "text-orange-400",
  DAMAGED: "text-primary-600",
  OVERPRODUCTION: "text-brand-700",
  BURNT: "text-purple-600",
  DROPPED: "text-primary-600",
  UNKNOWN: "text-surface-600",
};

const REASON_FILTER_OPTIONS = [
  { value: "ALL", label: "All Reasons" },
  { value: "EXPIRED", label: "Expired" },
  { value: "SPOILED", label: "Spoiled" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "OVERPRODUCTION", label: "Overproduction" },
  { value: "BURNT", label: "Burnt" },
  { value: "DROPPED", label: "Dropped" },
  { value: "UNKNOWN", label: "Unknown" },
];

const DEPARTMENT_FILTER_OPTIONS = [
  { value: "ALL", label: "All Departments" },
  { value: "Kitchen", label: "Kitchen" },
  { value: "Prep Area", label: "Prep Area" },
  { value: "Storage", label: "Storage" },
  { value: "Bar", label: "Bar" },
];

const PERIOD_FILTER_OPTIONS = [
  { value: "All Time", label: "All Time" },
  { value: "Today", label: "Today" },
  { value: "This Week", label: "This Week" },
  { value: "This Month", label: "This Month" },
];

const TAB_OPTIONS = [
  { value: "history", label: "Wastage History" },
  { value: "expiry", label: "Expiry Alerts" },
  { value: "batch", label: "Batch Management" },
];

const WastageTable = ({ onEdit, refreshKey, onDeleted }) => {
  const [activeTab, setActiveTab] = useState("history");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterValues, setFilterValues] = useState({
    reason: "ALL",
    department: "ALL",
    period: "All Time",
  });
  const [page, setPage] = useState(1);

  const fetchRecords = useCallback(async () => {
    const params = new URLSearchParams({
      search: searchTerm,
      reason: filterValues.reason,
      department: filterValues.department,
      period: filterValues.period,
      page,
      limit: 5,
    });

    const res = await fetch(
      `${API_BASE_URL}/inventory/wastage?${params.toString()}`,
    );
    const data = await res.json();

    if (!res.ok || !data.success) throw new Error(data.message);

    return {
      records: data.data.records,
      pagination: data.data.pagination,
    };
  }, [searchTerm, filterValues, page]);

  const {
    data: fetchResult,
    loading,
    refresh,
  } = useAsyncData(fetchRecords, [searchTerm, filterValues, page, refreshKey]);

  const records = fetchResult?.records || [];
  const pagination = fetchResult?.pagination || {
    page: 1,
    totalPages: 1,
    totalRecords: 0,
  };

  // Reset page when filters/search change
  // oxlint-disable react/set-state-in-effect
  // oxlint-disable react-hooks/exhaustive-deps
  useEffect(() => {
    setPage(1);
  }, [searchTerm, filterValues]);

  const handleDelete = async (row) => {
    const confirmed = window.confirm(
      `Delete wastage record for "${row.itemName}"? This will restore ${row.quantity} ${row.unit} back to stock.`,
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE_URL}/inventory/wastage/${row._id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok || !data.success) throw new Error(data.message);

      await refresh();
      onDeleted?.();
    } catch (err) {
      console.error("Delete wastage error:", err);
      alert(err.message || "Failed to delete record.");
    }
  };

  const columns = [
    {
      key: "serialNumber",
      label: "#",
      render: (_, i) => (pagination.page - 1) * 5 + i + 1,
    },
    {
      key: "date",
      label: "Date",
      render: (row) =>
        new Date(row.date).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
    },
    { key: "itemName", label: "Item Name" },
    {
      key: "batchNumber",
      label: "Batch No.",
      render: (row) => row.batchNumber || "-",
    },
    { key: "quantity", label: "Quantity" },
    { key: "unit", label: "Unit" },
    {
      key: "reason",
      label: "Reason",
      render: (row) => (
        <span
          className={`text-xs font-medium ${REASON_BADGE_COLOR[row.reason] || "text-surface-600"}`}
        >
          {row.reason}
        </span>
      ),
    },
    { key: "department", label: "Department" },
    {
      key: "totalCost",
      label: "Cost (₹)",
      render: (row) => `₹${Number(row.totalCost || 0).toLocaleString("en-IN")}`,
    },
    { key: "notes", label: "Notes", render: (row) => row.notes || "-" },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex items-center justify-center gap-1">
          <EditButton onClick={() => onEdit?.(row)} />
          <DeleteButton onClick={() => handleDelete(row)} />
        </div>
      ),
    },
  ];

  return (
    <div className="bg-slate border-surface-200/70 rounded-xl border p-5">
      <div className="mb-4">
        <Tabs
          tabs={TAB_OPTIONS}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === "history" && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-brand-900 text-base font-semibold">
              Wastage History
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <SearchBar
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                placeholder="Search items..."
              />

              <Filters
                filters={[
                  { name: "reason", options: REASON_FILTER_OPTIONS },
                  { name: "department", options: DEPARTMENT_FILTER_OPTIONS },
                  { name: "period", options: PERIOD_FILTER_OPTIONS },
                ]}
                values={filterValues}
                onChange={(name, value) =>
                  setFilterValues((prev) => ({ ...prev, [name]: value }))
                }
              />
            </div>
          </div>

          <Table
            columns={columns}
            data={records}
            emptyMessage="No wastage records found"
            loading={loading}
          />

          <div className="mt-2 flex items-center justify-between">
            <p className="text-surface-600 px-2 text-xs">
              Showing {records.length === 0 ? 0 : (pagination.page - 1) * 5 + 1}
              -{(pagination.page - 1) * 5 + records.length} of{" "}
              {pagination.totalRecords} records
            </p>

            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          </div>
        </>
      )}

      {activeTab === "expiry" && <ExpiryAlertsTable refreshKey={refreshKey} />}

      {activeTab === "batch" && (
        <BatchManagementTable refreshKey={refreshKey} />
      )}
    </div>
  );
};

export default WastageTable;
