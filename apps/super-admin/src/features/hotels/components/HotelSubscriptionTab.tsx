import { useState } from "react";
import { AlertTriangle, Clock3, Download, Plus, UserRound } from "lucide-react";
import { Button } from "@hotelos/ui/components";
import { subscriptionsApi } from "@hotelos/api";
import Badge from "../../../components/ui/Badge.jsx";
import ManageSubscriptionForm from "../../subscriptions/components/ManageSubscriptionForm.jsx";
import {
  useCancelQueuedDowngrade,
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
  const [downgradeError, setDowngradeError] = useState("");
  const { subscriptions = [] } = useSubscriptions();
  const cancelDowngrade = useCancelQueuedDowngrade();
  const { plans = [] } = usePlans();
  const hotelId = String((hotel as { _id?: string })._id || "");
  const { invoices = [] } = useHotelSubscriptionInvoices(hotelId);
  const [downloadError, setDownloadError] = useState("");

  const subscription = subscriptions.find(
    (item: { hotelId?: string }) => String(item.hotelId) === hotelId,
  );

  const cancelQueuedDowngrade = async () => {
    setDowngradeError("");
    try {
      await cancelDowngrade.mutateAsync(hotelId);
      setNotice(
        "Queued downgrade cancelled. The current plan and term are unchanged.",
      );
    } catch (err) {
      setDowngradeError(
        err instanceof Error
          ? err.message
          : "Could not cancel the queued downgrade.",
      );
    }
  };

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
      {downgradeError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {downgradeError}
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
          {subscription?.daysRemaining !== null &&
            subscription?.daysRemaining !== undefined && (
              <span
                className={`mt-1 block text-xs font-semibold ${
                  subscription?.isInGrace || subscription?.status === "EXPIRED"
                    ? "text-rose-600"
                    : subscription?.expiringSoon
                      ? "text-amber-600"
                      : "text-brand-500"
                }`}
              >
                {subscription?.isInGrace
                  ? `GRACE — access until ${formatDate(subscription.graceEndsAt)}`
                  : Number(subscription.daysRemaining) >= 0
                    ? `${subscription.daysRemaining} day${
                        Number(subscription.daysRemaining) === 1 ? "" : "s"
                      } remaining`
                    : `Expired ${Math.abs(Number(subscription.daysRemaining))} day${
                        Math.abs(Number(subscription.daysRemaining)) === 1
                          ? ""
                          : "s"
                      } ago`}
              </span>
            )}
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

      {(subscription?.isInGrace ||
        subscription?.status === "EXPIRED" ||
        subscription?.expiringSoon) && (
        <div
          className={`flex flex-wrap items-start gap-3 rounded-xl border p-4 text-sm ${
            subscription?.status === "EXPIRED" && !subscription?.isInGrace
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {subscription?.isInGrace
                ? "GRACE period active"
                : subscription?.status === "EXPIRED"
                  ? "Subscription expired"
                  : "Subscription expiring soon"}
            </p>
            <p className="mt-1 text-xs">
              {subscription?.isInGrace
                ? `Term ended ${formatDate(subscription?.endDate)}. Access continues for ${subscription?.graceDays ?? 0} grace day(s) until ${formatDate(subscription?.graceEndsAt)}.`
                : subscription?.status === "EXPIRED"
                  ? `Access ended on ${formatDate(subscription?.endDate || hotel.subscriptionEndDate)}. Renew to restore access.`
                  : `${subscription?.daysRemaining} day${
                      Number(subscription?.daysRemaining) === 1 ? "" : "s"
                    } left until ${formatDate(subscription?.endDate || hotel.subscriptionEndDate)}. Renew before then to avoid interruption.`}
            </p>
          </div>
          <Clock3 size={16} className="shrink-0 opacity-60" />
        </div>
      )}

      <div className="border-surface-200 bg-surface-50 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border px-4 py-3 text-xs">
        <span className="text-brand-500 flex items-center gap-1.5 font-semibold uppercase">
          <UserRound size={14} /> Owner contact
        </span>
        <span className="text-brand-900 font-semibold">
          {subscription?.ownerContact?.name || "Property owner"}
        </span>
        {subscription?.ownerContact?.email && (
          <a
            href={`mailto:${subscription.ownerContact.email}`}
            className="text-primary-600 underline"
          >
            {subscription.ownerContact.email}
          </a>
        )}
        {subscription?.ownerContact?.phone && (
          <span className="text-brand-700">
            {subscription.ownerContact.phone}
          </span>
        )}
      </div>

      {subscription?.queuedPlan && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          <div>
            <p className="font-semibold">
              Downgrade scheduled for{" "}
              {formatDate(subscription.queuedPlan.effectiveFrom)}
            </p>
            <p className="mt-1 text-xs text-sky-800">
              {[
                subscription.queuedPlan.pmsPlanCode,
                subscription.queuedPlan.posPlanCode,
              ]
                .filter(Boolean)
                .join(" + ") || "Lower-cost plan"}{" "}
              takes effect at the current expiry. No credit or refund is
              applied.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            disabled={cancelDowngrade.isPending}
            onClick={cancelQueuedDowngrade}
          >
            {cancelDowngrade.isPending ? "Cancelling…" : "Cancel downgrade"}
          </Button>
        </div>
      )}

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
