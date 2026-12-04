import { useState } from "react";
import { Download, Plus } from "lucide-react";
import { Button } from "@hotelos/ui/components";
import { subscriptionsApi } from "@hotelos/api";
import Badge from "../../../components/ui/Badge.jsx";
import ManageSubscriptionForm from "../../subscriptions/components/ManageSubscriptionForm.jsx";
import {
  useHotelSubscriptionInvoices,
  usePlans,
  useSubscriptions,
} from "../../subscriptions/hooks/useSubscriptions.js";
import {
  formatDate,
  statusVariant,
} from "../../subscriptions/utils/subscriptionUi.js";
import type { Hotel, HotelEditSection } from "../types.ts";

export interface HotelSubscriptionTabProps {
  hotel: Hotel;
  onEditSection: (section: HotelEditSection) => void;
}

const money = (value: unknown) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

export const HotelSubscriptionTab: React.FC<HotelSubscriptionTabProps> = ({
  hotel,
  onEditSection,
}) => {
  const [manageOpen, setManageOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const { subscriptions = [] } = useSubscriptions();
  const { plans = [] } = usePlans();
  const { invoices = [] } = useHotelSubscriptionInvoices(
    String((hotel as { _id?: string })._id || ""),
  );
  const [downloadError, setDownloadError] = useState("");

  const subscription = subscriptions.find(
    (item: { hotelId?: string }) =>
      String(item.hotelId) === String((hotel as { _id?: string })._id),
  );

  const download = async (invoice: { _id: string; invoiceNumber: string }) => {
    setDownloadError("");
    try {
      const blob = await subscriptionsApi.downloadSubscriptionInvoicePdf(
        invoice._id,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${invoice.invoiceNumber}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : "Could not download the invoice.",
      );
    }
  };

  const limits = subscription?.limits || {};
  const usage = subscription?.usage || {};

  return (
    <div className="border-surface-200 space-y-6 rounded-2xl border bg-white p-6 shadow-xs">
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-brand-900 mb-1 text-lg font-semibold">
            Subscription &amp; Billing
          </h3>
          <p className="text-brand-500 text-sm">
            Plan, entitlements, payment state and invoices for this property.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => onEditSection("subscription")}
          >
            Edit dates only
          </Button>
          <Button icon={Plus} onClick={() => setManageOpen(true)}>
            {subscription ? "Manage subscription" : "Add subscription"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="border-surface-200 bg-surface-50 rounded-xl border p-4">
          <span className="text-brand-500 block text-xs font-semibold uppercase">
            Assigned plans
          </span>
          <span className="font-display text-brand-900 mt-2 block text-base font-bold">
            {subscription?.pmsPlan?.name || "No PMS plan"}
          </span>
          <span className="text-brand-500 mt-1 block text-xs">
            {subscription?.posPlan?.name || "No POS plan"}
          </span>
        </div>
        <div className="border-surface-200 bg-surface-50 rounded-xl border p-4">
          <span className="text-brand-500 block text-xs font-semibold uppercase">
            Status
          </span>
          <div className="mt-2">
            <Badge status={statusVariant(subscription?.status || hotel.status)}>
              {subscription?.status || hotel.status}
            </Badge>
          </div>
          <span className="text-brand-500 mt-2 block text-xs">
            {subscription?.billingCycle || "—"} billing
          </span>
        </div>
        <div className="border-surface-200 bg-surface-50 rounded-xl border p-4">
          <span className="text-brand-500 block text-xs font-semibold uppercase">
            Usage / limits
          </span>
          <div className="text-brand-900 mt-2 space-y-1 text-xs">
            <div>
              Rooms: {usage.rooms ?? 0} / {limits.maxRooms ?? "∞"}
            </div>
            <div>
              Outlets: {usage.outlets ?? 0} / {limits.maxOutlets ?? "∞"}
            </div>
            <div>
              Users: {usage.users ?? 0} / {limits.maxUsers ?? "∞"}
            </div>
          </div>
        </div>
        <div className="border-surface-200 bg-surface-50 rounded-xl border p-4">
          <span className="text-brand-500 block text-xs font-semibold uppercase">
            Term
          </span>
          <div className="text-brand-900 mt-2 text-xs">
            <div>
              Start:{" "}
              {formatDate(
                subscription?.startDate || hotel.subscriptionStartDate,
              )}
            </div>
            <div>
              End:{" "}
              {formatDate(subscription?.endDate || hotel.subscriptionEndDate)}
            </div>
          </div>
        </div>
      </div>

      <div>
        <h4 className="text-brand-900 mb-3 text-sm font-bold">
          Subscription invoices
        </h4>
        {downloadError && (
          <div className="mb-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">
            {downloadError}
          </div>
        )}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="p-3">Invoice #</th>
                <th className="p-3">Plans</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3">Gateway</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">PDF</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice._id} className="border-t border-slate-100">
                  <td className="p-3 font-medium text-slate-900">
                    {invoice.invoiceNumber}
                  </td>
                  <td className="p-3 text-slate-600">
                    {[invoice.pmsPlanCode, invoice.posPlanCode]
                      .filter(Boolean)
                      .join(" + ") || "—"}
                  </td>
                  <td className="p-3 text-right font-semibold">
                    {money(invoice.totalAmount)}
                  </td>
                  <td className="p-3 text-slate-600">{invoice.gateway}</td>
                  <td className="p-3">
                    <Badge status={statusVariant(invoice.status)}>
                      {invoice.status}
                    </Badge>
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
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-5 text-center text-slate-500">
                    No invoices for this hotel yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {manageOpen && (
        <ManageSubscriptionForm
          hotel={hotel}
          subscription={subscription}
          plans={plans}
          onClose={() => setManageOpen(false)}
          onSaved={(saved) => {
            setManageOpen(false);
            setNotice(
              saved?.message ||
                "Subscription saved. Check the invoice list for payment status.",
            );
          }}
        />
      )}
    </div>
  );
};

export default HotelSubscriptionTab;
