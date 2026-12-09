import { useState } from "react";
import { Download } from "lucide-react";
import { Button, Header } from "@hotelos/ui/components";
import { subscriptionsApi } from "@hotelos/api";
import { useAllSubscriptionInvoices } from "../hooks/useSubscriptions.js";
import { formatDate, statusVariant } from "../utils/subscriptionUi.js";
import Badge from "../../../components/ui/Badge.jsx";

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  })}`;

export default function InvoicesPage() {
  const { invoices = [], isLoading, error } = useAllSubscriptionInvoices();
  const [search, setSearch] = useState("");
  const [downloadError, setDownloadError] = useState("");

  const filtered = invoices.filter((invoice) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      invoice.invoiceNumber,
      invoice.hotelId?.name,
      invoice.hotelId?.hotelCode,
      invoice.cfOrderId,
      invoice.offerCode,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q));
  });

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
    <div>
      <Header
        pageTitle="SaaS Invoices"
        pageDescription="GST invoices for every subscription payment across all hotels."
      />
      <div className="mx-auto max-w-7xl space-y-4 p-6">
        {(error || downloadError) && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error?.message || downloadError}
          </div>
        )}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search invoice #, hotel, order ID or offer…"
          className="w-full max-w-sm rounded-xl border border-slate-200 px-3 py-2 text-sm"
        />
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="p-3">Invoice #</th>
                <th className="p-3">Hotel</th>
                <th className="p-3">Plans</th>
                <th className="p-3">Cycle</th>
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
                  <td className="p-3 text-slate-600">{invoice.billingCycle}</td>
                  <td className="p-3 text-right font-semibold text-slate-900">
                    {money(invoice.totalAmount)}
                  </td>
                  <td className="p-3 text-xs text-slate-600">
                    {invoice.gateway}
                    {invoice.cfOrderId && (
                      <div className="truncate text-slate-400">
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
              {!isLoading && filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-slate-500">
                    {search
                      ? "No invoices match this search."
                      : "No subscription invoices yet — they appear when a hotel checks out or is billed."}
                  </td>
                </tr>
              )}
              {isLoading && (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-slate-500">
                    Loading invoices…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
