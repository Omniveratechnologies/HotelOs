import { useState, useCallback, useEffect } from "react";
import { Header } from "@hotelos/ui/components";
import { auditApi } from "@hotelos/api";
import { formatDate } from "../../subscriptions/utils/subscriptionUi.js";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({});
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fetchLogs = useCallback(async () => {
    setError("");
    try {
      const filters = {};
      if (search) filters.event = search;
      if (actorFilter) filters.actorUserId = actorFilter;
      if (fromDate) filters.fromDate = fromDate;
      if (toDate) filters.toDate = toDate;
      const data = await auditApi.fetchAuditLogs(filters);
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || "Could not load audit logs.");
    }
  }, [search, actorFilter, fromDate, toDate]);

  const fetchStats = useCallback(async () => {
    try {
      const filters = {};
      if (fromDate) filters.fromDate = fromDate;
      if (toDate) filters.toDate = toDate;
      const data = await auditApi.fetchAuditStats(filters);
      setStats(data || {});
    } catch {
      // Stats are non-fatal
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    fetchLogs();
    fetchStats();
  }, [fetchLogs, fetchStats]);

  const filteredLogs = logs.filter((log) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      log.actor?.username,
      log.actor?.role,
      log.target?.username,
      log.event,
      log.details?.action,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q));
  });

  const statusVariant = (success) =>
    success
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : "text-rose-700 bg-rose-50 border-rose-200";

  return (
    <div>
      <Header
        pageTitle="Audit Logs"
        pageDescription="Immutable record of all authentication and account management events across the platform."
      />
      <div className="mx-auto max-w-7xl space-y-4 p-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Total events</p>
            <p className="text-2xl font-bold text-slate-900">
              {stats.total || logs.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Successful</p>
            <p className="text-2xl font-bold text-emerald-700">
              {stats.byOutcome?.true || 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Failed</p>
            <p className="text-2xl font-bold text-rose-700">
              {stats.byOutcome?.false || 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Top actor</p>
            <p className="truncate text-2xl font-bold text-slate-900">
              {stats.topActors?.[0]?._id || "—"}
            </p>
          </div>
        </div>

        <div className="grid items-end gap-3 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Search
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Actor, event, action…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Event type
            </label>
            <input
              value={eventFilter || ""}
              onChange={(e) => setEventFilter(e.target.value)}
              placeholder="e.g. auth.login.success"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Actor
            </label>
            <input
              value={actorFilter || ""}
              onChange={(e) => setActorFilter(e.target.value)}
              placeholder="e.g. superadmin"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              From date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              To date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                fetchLogs();
                fetchStats();
              }}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Apply
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Role</th>
                <th className="p-3">Event</th>
                <th className="p-3">Target</th>
                <th className="p-3">Outcome</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="p-6 text-center text-sm text-slate-500"
                  >
                    No audit logs found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr
                    key={log._id || log.timestamp}
                    className="hover:bg-slate-50"
                  >
                    <td className="p-3 font-mono text-xs text-slate-600">
                      {formatDate(log.timestamp)}
                    </td>
                    <td className="p-3 text-xs font-medium text-slate-900">
                      {log.actor?.username || "—"}
                    </td>
                    <td className="p-3 text-xs text-slate-600">
                      {log.actor?.role || "—"}
                    </td>
                    <td className="max-w-xs truncate p-3 text-xs text-slate-900">
                      {log.event}
                    </td>
                    <td className="max-w-xs truncate p-3 text-xs text-slate-600">
                      {log.target?.username || "—"}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${statusVariant(
                          log.success,
                        )}`}
                      >
                        {log.success ? "Success" : "Failed"}
                      </span>
                    </td>
                    <td className="max-w-xs truncate p-3 text-xs text-slate-500">
                      {log.details?.action || log.details?.message || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
