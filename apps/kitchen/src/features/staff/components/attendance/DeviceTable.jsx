import {
  Filter as FiFilter,
  MoreVertical as FiMoreVertical,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Table from "@/components/ui/Table";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/ui/SearchBar";
import EditButton from "@/components/ui/button/EditButton";
import { DeviceStatusBadge, DeviceTypePill } from "./DeviceBadges.jsx";
import { STATUS_OPTIONS, formatLastSync } from "../../utils/deviceFormat.js";
import { formatNumber } from "../../utils/attendanceFormat.js";
import { EMPTY_ARRAY } from "@/constants/defaults.js";

const EMPTY_PAGINATION = { page: 1, limit: 10, total: 0, totalPages: 1 };

const RowMenu = ({ device, actions }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (event) =>
      ref.current && !ref.current.contains(event.target) && setOpen(false);
    const onEscape = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const live = device.status !== "OFFLINE";

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More actions for ${device.name}`}
        className="text-surface-600 hover:bg-background-100 hover:text-brand-900 rounded-md p-2 transition"
      >
        <FiMoreVertical size={15} />
      </button>

      {open && (
        <div
          role="menu"
          className="border-surface-200 absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-lg border bg-white text-left shadow-xl"
        >
          {actions.map((action) => {
            const disabled = action.needsLive && !live;
            return (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                disabled={disabled}
                title={disabled ? "The device is offline" : undefined}
                onClick={() => {
                  setOpen(false);
                  action.onClick(device);
                }}
                className={`hover:bg-background-100 block w-full px-4 py-2.5 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  action.danger
                    ? "text-rose-600"
                    : "text-surface-600 hover:text-brand-900"
                }`}
              >
                {action.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const DeviceTable = ({
  devices = EMPTY_ARRAY,
  loading = false,
  error = "",
  onRetry,
  pagination = EMPTY_PAGINATION,
  onPageChange,
  onLimitChange,
  search,
  onSearchChange,
  status = "ALL",
  onStatusChange,
  hasActiveFilters = false,
  sortBy,
  sortDirection = "asc",
  onSort,
  onView,
  onEdit,
  onCommand,
  onRegenerate,
  onRemove,
}) => {
  const { page, limit, total, totalPages } = {
    ...EMPTY_PAGINATION,
    ...pagination,
  };
  const from = total === 0 ? 0 : (page - 1) * limit + 1;

  const menu = [
    { label: "View details", onClick: onView },
    {
      label: "Test connection",
      needsLive: true,
      onClick: (device) => onCommand?.(device, "TEST_CONNECTION"),
    },
    {
      label: "Sync now",
      needsLive: true,
      onClick: (device) => onCommand?.(device, "SYNC_NOW"),
    },
    {
      label: "Restart",
      needsLive: true,
      onClick: (device) => onCommand?.(device, "RESTART"),
    },
    { label: "New device token", onClick: onRegenerate },
    { label: "Remove device", danger: true, onClick: onRemove },
  ];

  const columns = [
    { key: "serialNumber", label: "#", render: (_row, index) => from + index },
    {
      key: "name",
      label: "Device Name",
      sortable: true,
      render: (device) => (
        <button
          type="button"
          onClick={() => onView?.(device)}
          className="text-surface-600 hover:text-primary-600 text-left font-medium"
        >
          {device.name}
        </button>
      ),
    },
    {
      key: "deviceCode",
      label: "Device ID",
      sortable: true,
      render: (device) => (
        <span className="text-surface-600 font-mono text-[11px]">
          {device.deviceCode}
        </span>
      ),
    },
    {
      key: "type",
      label: "Type",
      sortable: true,
      render: (device) => <DeviceTypePill type={device.type} />,
    },
    { key: "location", label: "Location", sortable: true },
    {
      key: "ipAddress",
      label: "IP Address",
      render: (device) => device.ipAddress || "-",
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (device) => <DeviceStatusBadge status={device.status} />,
    },
    {
      key: "lastSyncAt",
      label: "Last Sync",
      sortable: true,
      render: (device) => (
        <span className="whitespace-nowrap">
          {formatLastSync(device.lastSyncAt)}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (device) => (
        <div className="flex items-center justify-center">
          <EditButton onClick={() => onEdit?.(device)} />
          <RowMenu device={device} actions={menu} />
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <h2 className="text-brand-900 text-sm font-semibold">
          All Devices ({formatNumber(total)})
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <SearchBar
            searchTerm={search}
            setSearchTerm={onSearchChange}
            placeholder="Search devices..."
          />

          <label className="text-surface-600 relative text-xs">
            <FiFilter
              size={13}
              className="text-surface-600 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <select
              value={status}
              onChange={(event) => onStatusChange?.(event.target.value)}
              aria-label="Filter by status"
              className="border-surface-200 bg-background-50 text-surface-600 rounded-lg border py-2 pr-3 pl-8 text-sm outline-none focus:border-white"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-surface-600 flex items-center gap-2 text-xs">
            Show
            <select
              value={limit}
              onChange={(event) => onLimitChange?.(Number(event.target.value))}
              aria-label="Rows per page"
              className="border-surface-200 bg-background-50 text-surface-600 rounded-md border px-2 py-1.5 text-xs outline-none"
            >
              {[10, 25, 50].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="px-3">
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
          totalItems={total}
          pageSize={limit}
          itemLabel="devices"
        />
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
      ) : loading && devices.length === 0 ? (
        <div className="text-surface-600 px-4 py-12 text-center text-sm">
          Loading devices...
        </div>
      ) : (
        <div
          className={`${loading ? "opacity-60" : ""} transition-opacity [&_td]:px-2 [&_td]:py-2.5 [&_td]:text-xs [&_th]:px-2 [&_th]:py-2.5 [&_th]:text-[11px] [&_th]:font-medium`}
        >
          <Table
            columns={columns}
            data={devices}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={onSort}
            minWidthClass="min-w-[880px]"
            emptyMessage={
              hasActiveFilters
                ? "No devices match these filters."
                : "No devices yet. Use Add Device to register one."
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
          itemLabel="devices"
        />
      </div>
    </div>
  );
};

export default DeviceTable;
