import { useState } from "react";
import { Link } from "react-router";
import { Header, KpiTile } from "@hotelos/ui/components";
import { useQuery } from "@hotelos/query";
import { reportsApi } from "@hotelos/api";
import { IndianRupee, BarChart3, Calendar, Sparkles } from "lucide-react";

export default function ReportsPage() {
  const [period, setPeriod] = useState("month");

  const { data, isLoading, error } = useQuery({
    queryKey: ["sub-admin-reports", period],
    queryFn: () => reportsApi.getReportData({ period }),
  });

  const report = data || {};
  const rooms = report.rooms || {};
  const bookings = report.bookings || {};
  const revenue = report.revenue || {};
  const recentBookings = Array.isArray(bookings.recentBookings)
    ? bookings.recentBookings
    : [];

  return (
    <div className="bg-background-50 flex min-w-0 flex-1 flex-col">
      <Header
        pageTitle="Operational Reports"
        pageDescription="Occupancy, revenue, and front-desk summary for your property."
      >
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <Link
            to="/intelligence/reports"
            className="bg-brand-900 hover:bg-brand-800 rounded-xl px-4 py-2 text-xs font-semibold text-white transition"
          >
            Analytics Export
          </Link>
        </div>
      </Header>

      <main className="space-y-6 px-6 py-8 lg:px-10">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error.message || "Failed to load operational reports."}
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading property reports…
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiTile
              label="Total Revenue"
              value={`₹${Number(revenue.totalRevenue ?? revenue.collectedRevenue ?? 0).toLocaleString("en-IN")}`}
              icon={IndianRupee}
            />
            <KpiTile
              label="Occupancy Rate"
              value={`${Number(rooms.occupancyRate ?? 0)}%`}
              icon={BarChart3}
            />
            <KpiTile
              label="Total Bookings"
              value={String(
                bookings.bookingsInPeriod ?? bookings.totalBookings ?? 0,
              )}
              icon={Calendar}
            />
            <KpiTile
              label="Avg. Daily Rate (ADR)"
              value={`₹${Number(revenue.avgDailyRate ?? 0).toLocaleString("en-IN")}`}
              icon={Sparkles}
            />
          </div>
        )}

        {recentBookings.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-brand-900 text-base font-bold">
                Recent Bookings in Period
              </h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase">
                  <th className="px-5 py-3">Guest</th>
                  <th className="px-5 py-3">Room</th>
                  <th className="px-5 py-3">Channel</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.slice(0, 10).map((b, idx) => (
                  <tr key={b._id || b.id || idx}>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {b.guestName || "Guest"}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {b.roomNumber && b.roomNumber !== "N/A"
                        ? `${b.roomNumber} (${b.roomType || "Room"})`
                        : b.roomType || "—"}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {b.channel || "Direct"}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
