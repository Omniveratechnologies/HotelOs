import { useMemo, useState } from "react";
import { ArrowDownUp, Download, Search } from "lucide-react";
import { Button, Header } from "@hotelos/ui/components";
import { subscriptionsApi } from "@hotelos/api";
import { TableSkeleton } from "../../../components/ui/States.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import { useTransactions } from "../hooks/useTransactions.js";
import {
  formatDate,
  statusVariant,
} from "../../subscriptions/utils/subscriptionUi.js";

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  })}`;

export default function TransactionsPage() {
  const { invoices = [], isLoading, error } = useTransactions();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [sortDesc, setSortDesc] = useState(true);
  const [downloadError, setDownloadError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices
      .filter((invoice) => {
        const matchesQuery =
          !q ||
          [
            invoice.invoiceNumber,
            invoice.hotelId?.name,
            invoice.hotelId?.hotelCode,
            invoice.hotelId?.email,
            invoice.cfOrderId,
            invoice.offerCode,
          ]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(q));
        const matchesStatus = status === "ALL" || invoice.status === status;
        return matchesQuery && matchesStatus;
      })
      .toSorted((a, b) => {
        const left = new Date(a.paidAt || a.createdAt || 0).getTime();
        const right = new Date(b.paidAt || b.createdAt || 0).getTime();
        return sortDesc ? right - left : left - right;
      });
  }, [invoices, query, status, sortDesc]);

  const paidTotal = invoices
    .filter((invoice) => invoice.status === "PAID")
    .reduce((sum, invoice) => sum + Number(invoice.totalAmount || 0), 0);
  const pendingCount = invoices.filter(
    (invoice) => invoice.status === "PENDING",
  ).length;

  const download = async (invoice) => {
    setDownloadError("");
    try {
      const blob = await subscriptionsApi.downloadSubscriptionInvoicePdf(
        invoice._id,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${invoice.invoiceNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err?.message || "Could not download the invoice.");
    }
  };

  return (
    <>
      <Header
        pageTitle="Transactions"
        pageDescription={`${money(paidTotal)} collected from paid subscriptions · ${pendingCount} awaiting payment`}
      />

      <main className="flex-1 space-y-5 px-6 py-8 lg:px-10">
        {(error || downloadError) && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error || downloadError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search
              size={16}
              className="text-brand-700/60 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice #, hotel, order ID or offer…"
              className="border-surface-200 w-full rounded-lg border bg-white py-2.5 pr-3 pl-9 text-sm outline-none"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border-surface-200 rounded-lg border bg-white px-3 py-2.5 text-sm"
          >
            <option value="ALL">All statuses</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="VOID">Void</option>
          </select>
          <button
            onClick={() => setSortDesc((value) => !value)}
            className="border-surface-200 flex items-center gap-2 rounded-lg border bg-white px-3.5 py-2.5 text-sm font-medium"
          >
            <ArrowDownUp size={15} />
            {sortDesc ? "Newest first" : "Oldest first"}
          </button>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={8} />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-900">
              {query || status !== "ALL"
                ? "No matching transactions"
                : "No subscription transactions yet"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {query || status !== "ALL"
                ? "Try a different search or status filter."
                : "Invoices appear here when a hotel checks out via Cashfree or is billed."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="p-3">Invoice #</th>
                  <th className="p-3">Hotel</th>
                  <th className="p-3">Plans</th>
                  <th className="p-3 text-right">Total (incl. GST)</th>
                  <th className="p-3">Gateway / Order</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Paid at</th>
                  <th className="p-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((invoice) => (
                  <tr key={invoice._id} className="border-t border-slate-100">
                    <td className="p-3 font-semibold text-slate-900">
                      {invoice.invoiceNumber}
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-900">
                        {invoice.hotelId?.name || "—"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {invoice.hotelId?.hotelCode || ""}
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">
                      {[invoice.pmsPlanCode, invoice.posPlanCode]
                        .filter(Boolean)
                        .join(" + ") || "—"}
                    </td>
                    <td className="p-3 text-right font-semibold text-slate-900">
                      {money(invoice.totalAmount)}
                    </td>
                    <td className="p-3 text-xs text-slate-600">
                      {invoice.gateway}
                      {invoice.cfOrderId && (
                        <div className="max-w-[180px] truncate text-slate-400">
                          {invoice.cfOrderId}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <Badge status={statusVariant(invoice.status)}>
                        {invoice.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-slate-600">
                      {formatDate(invoice.paidAt)}
                    </td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Download}
                        onClick={() => download(invoice)}
                      >
                        PDF
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
