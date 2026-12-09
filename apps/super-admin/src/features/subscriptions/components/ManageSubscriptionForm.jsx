import { useMemo, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, Input, Modal } from "@hotelos/ui/components";
import {
  useCreateSubscriptionPaymentLink,
  useMarkSubscriptionPaid,
  useSaveSubscription,
} from "../hooks/useSubscriptions.js";
import {
  formToSubscriptionPayload,
  subscriptionToForm,
} from "../utils/subscriptionUi.js";

const FIELD = "border-surface-200 w-full rounded-xl border px-3 py-2 text-sm";
const LABEL = "text-brand-700 mb-1 block text-xs font-semibold";

const INTENT_OPTIONS = [
  {
    key: "NEW",
    label: "New",
    description:
      "Start a fresh term from the selected start date, charged in full.",
  },
  {
    key: "EXTEND",
    label: "Extend",
    description:
      "Adds a new term at the current expiry, charged in full with no credit.",
  },
  {
    key: "UPGRADE",
    label: "Upgrade",
    description:
      "Starts immediately and credits the unused part of the current period.",
  },
  {
    key: "DOWNGRADE",
    label: "Downgrade",
    description:
      "Takes effect at current expiry, no credit/refund. The lower-cost plan is queued until the current term ends.",
  },
];

function Select({ label, value, onChange, children, id }) {
  return (
    <div>
      <label className={LABEL} htmlFor={id}>
        {label}
      </label>
      <select id={id} className={FIELD} value={value} onChange={onChange}>
        {children}
      </select>
    </div>
  );
}

export default function ManageSubscriptionForm({
  hotel,
  subscription,
  plans,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(() => subscriptionToForm(subscription));
  const [validationError, setValidationError] = useState("");
  const [result, setResult] = useState(null);

  const saveMutation = useSaveSubscription();
  const linkMutation = useCreateSubscriptionPaymentLink();
  const paidMutation = useMarkSubscriptionPaid();
  const isSaving =
    saveMutation.isPending || linkMutation.isPending || paidMutation.isPending;

  const pmsPlans = useMemo(
    () => (plans || []).filter((p) => p.businessType === "HOTEL"),
    [plans],
  );
  const posPlans = useMemo(
    () => (plans || []).filter((p) => p.businessType === "RESTAURANT"),
    [plans],
  );
  const isNexus =
    String(form.pmsPlanCode).startsWith("NEXUS") ||
    String(form.posPlanCode).startsWith("NEXUS");
  const selectedIntents = Array.isArray(form.intent)
    ? form.intent
    : [form.intent].filter(Boolean);
  const selectedIntent =
    INTENT_OPTIONS.find((option) => option.key === selectedIntents[0]) ||
    INTENT_OPTIONS[0];

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    if (!form.pmsPlanCode && !form.posPlanCode) {
      return "Select at least a PMS plan or a POS plan.";
    }
    if (
      selectedIntents.includes("DOWNGRADE") &&
      selectedIntents.includes("UPGRADE")
    ) {
      return "DOWNGRADE cannot be combined with UPGRADE. Choose one billing intent.";
    }
    if (selectedIntents.includes("DOWNGRADE")) {
      if (
        !subscription?.endDate ||
        new Date(subscription.endDate) <= new Date()
      ) {
        return "A downgrade requires an active paid period that has not expired.";
      }
      if (subscription?.queuedPlan?.effectiveFrom) {
        return "A downgrade is already queued for this property.";
      }
      if (form.paymentMethod === "DIRECT") {
        return "A downgrade requires payment: use a Cashfree link or record an offline payment.";
      }
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      return "End date must be after the start date.";
    }
    if (Number(form.posOutletCount) < 1 && form.posPlanCode) {
      return "At least one POS outlet is required when a POS plan is selected.";
    }
    if (form.paymentMethod === "OFFLINE") {
      if (!String(form.transactionId).trim()) {
        return "Enter the transaction / reference ID for the offline payment.";
      }
    }
    if (isNexus && Number(form.agreedMonthlyAmount) <= 0) {
      return "Enter an agreed amount for custom-priced Nexus plans.";
    }
    return "";
  };

  const submit = async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setValidationError(problem);
      return;
    }
    setValidationError("");
    setResult(null);

    try {
      const isDowngrade = selectedIntents.includes("DOWNGRADE");
      const hotelId = subscription?.hotelId || hotel?._id || hotel?.id;
      const offlinePayload = {
        transactionId: form.transactionId.trim(),
        paymentMode: form.paymentNotes || "OFFLINE",
        notes: [form.paymentNotes, form.paymentNotesDetail]
          .filter(Boolean)
          .join(" — "),
        ...(Number(form.agreedMonthlyAmount) > 0
          ? { amount: Number(form.agreedMonthlyAmount) }
          : {}),
      };
      let saved = null;
      let successMessage = "";

      if (isDowngrade) {
        // A downgrade must not overwrite the current term: the lower-cost plan
        // is paid now and queued until the current expiry. The payment-link
        // endpoint is the only one that carries the DOWNGRADE intent.
        const link = await linkMutation.mutateAsync({
          hotelId,
          payload: {
            pmsPlanCode: form.pmsPlanCode || null,
            posPlanCode: form.posPlanCode || null,
            posOutletCount: form.posPlanCode
              ? Math.max(1, Number(form.posOutletCount || 1))
              : 0,
            billingCycle: form.billingCycle,
            intent: "DOWNGRADE",
          },
        });
        const linkValue = link?.paymentUrl || link?.paymentSessionId || "";
        if (form.paymentMethod === "OFFLINE") {
          await paidMutation.mutateAsync({ hotelId, payload: offlinePayload });
          successMessage = `Downgrade queued for the current expiry after offline payment (Ref: ${form.transactionId.trim()}). No credit or refund was applied.`;
          setResult({ ok: true, message: successMessage });
        } else {
          successMessage = `Payment link generated for ${hotel?.name || "this hotel"}. After payment the lower-cost plan is queued for the current expiry (no credit or refund).${
            linkValue ? ` Link: ${linkValue}` : ""
          }`;
          setResult({
            ok: true,
            message: successMessage,
            detail: linkValue || null,
          });
        }
      } else {
        const requiresInvoice = form.paymentMethod !== "DIRECT";
        const payload = formToSubscriptionPayload({
          ...form,
          status: requiresInvoice ? "PENDING_PAYMENT" : "ACTIVE",
          activationMode: requiresInvoice
            ? "CASHFREE_CHECKOUT"
            : "DIRECT_ADMIN",
        });

        saved = await saveMutation.mutateAsync({ hotelId, data: payload });

        if (form.paymentMethod === "CASHFREE") {
          const link = await linkMutation.mutateAsync({
            hotelId,
            payload: {
              pmsPlanCode: payload.pmsPlanCode,
              posPlanCode: payload.posPlanCode,
              billingCycle: payload.billingCycle,
              intent: payload.intent,
            },
          });
          const linkValue = link?.paymentUrl || link?.paymentSessionId || "";
          successMessage = `Payment link generated for ${hotel?.name || "this hotel"}. The subscription activates automatically when the owner pays.${
            linkValue ? ` Link: ${linkValue}` : ""
          }`;
          setResult({
            ok: true,
            message: successMessage,
            detail: link?.paymentUrl || link?.paymentSessionId || null,
          });
        } else if (form.paymentMethod === "OFFLINE") {
          await paidMutation.mutateAsync({
            hotelId,
            payload: offlinePayload,
          });
          successMessage = `Payment recorded offline by Super Admin (Ref: ${form.transactionId.trim()}). Subscription activated.`;
          setResult({ ok: true, message: successMessage });
        } else {
          successMessage =
            "Subscription activated directly. No payment invoice was created.";
          setResult({ ok: true, message: successMessage });
        }
      }

      onSaved?.({ ...saved, message: successMessage });
    } catch (err) {
      setResult({
        ok: false,
        message: err?.message || "Could not save the subscription.",
      });
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Subscription — ${hotel?.name || "Hotel"}`}
      subtitle="Assign plans, limits, dates and choose how payment is collected."
      maxWidth="3xl"
    >
      <form onSubmit={submit} className="space-y-5">
        {(validationError || result) && (
          <div
            className={`rounded-xl border p-3 text-sm ${
              validationError || result?.ok === false
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {validationError || result?.message}
            {result?.detail && (
              <a
                href={result.detail}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block break-all underline"
              >
                Open payment link
              </a>
            )}
          </div>
        )}

        <section className="space-y-3">
          <h4 className="text-brand-900 text-sm font-bold">1. Plans</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              id="pmsPlanCode"
              label="Hotel PMS Plan"
              value={form.pmsPlanCode}
              onChange={(e) => set("pmsPlanCode", e.target.value)}
            >
              <option value="">None (POS only)</option>
              {pmsPlans.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} —{" "}
                  {p.pricingModel === "CUSTOM"
                    ? "Custom quote"
                    : `₹${p.monthlyPrice}/mo`}
                </option>
              ))}
            </Select>
            <Select
              id="posPlanCode"
              label="Restaurant POS Plan"
              value={form.posPlanCode}
              onChange={(e) => set("posPlanCode", e.target.value)}
            >
              <option value="">None (PMS only)</option>
              {posPlans.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} —{" "}
                  {p.pricingModel === "CUSTOM"
                    ? "Custom quote"
                    : `₹${p.monthlyPrice}/outlet/mo`}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="POS outlets"
              type="number"
              min={1}
              max={100}
              value={form.posOutletCount}
              onChange={(e) => set("posOutletCount", e.target.value)}
            />
            <Select
              id="billingCycle"
              label="Billing cycle"
              value={form.billingCycle}
              onChange={(e) => set("billingCycle", e.target.value)}
            >
              <option value="MONTHLY">Monthly</option>
              <option value="ANNUAL">Annual (20% PMS off)</option>
              <option value="CUSTOM">Custom (Nexus)</option>
            </Select>
            <Input
              label="Promo / offer code"
              value={form.offerCode}
              onChange={(e) => set("offerCode", e.target.value.toUpperCase())}
              placeholder="e.g. TEST20"
            />
          </div>
        </section>

        <section className="space-y-3">
          <h4 className="text-brand-900 text-sm font-bold">
            2. Billing intent
          </h4>
          <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1">
            {INTENT_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => set("intent", option.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  selectedIntent.key === option.key
                    ? "bg-slate-900 text-white"
                    : "text-slate-600"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p
            className={`rounded-lg p-3 text-xs ${
              selectedIntent.key === "DOWNGRADE"
                ? "bg-amber-50 text-amber-800"
                : "bg-sky-50 text-sky-800"
            }`}
          >
            {selectedIntent.description}
          </p>
        </section>

        <section className="space-y-3">
          <h4 className="text-brand-900 text-sm font-bold">3. Term & limits</h4>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Start date"
              type="date"
              value={form.startDate}
              onChange={(e) => set("startDate", e.target.value)}
            />
            <Input
              label="End date"
              type="date"
              value={form.endDate}
              onChange={(e) => set("endDate", e.target.value)}
            />
            <Select
              id="status"
              label="Subscription status"
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="PENDING_PAYMENT">Pending payment</option>
              <option value="ACTIVE">Active</option>
              <option value="TRIAL">Trial</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="EXPIRED">Expired</option>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Max rooms (blank = plan)"
              type="number"
              min={0}
              value={form.maxRooms}
              onChange={(e) => set("maxRooms", e.target.value)}
            />
            <Input
              label="Max outlets (blank = plan)"
              type="number"
              min={0}
              value={form.maxOutlets}
              onChange={(e) => set("maxOutlets", e.target.value)}
            />
            <Input
              label="Max users (blank = plan)"
              type="number"
              min={0}
              value={form.maxUsers}
              onChange={(e) => set("maxUsers", e.target.value)}
            />
          </div>
        </section>

        {isNexus && (
          <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <h4 className="text-sm font-bold text-amber-900">
              4. Nexus custom quote & devices
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Agreed monthly amount (₹)"
                type="number"
                min={0}
                value={form.agreedMonthlyAmount}
                onChange={(e) => set("agreedMonthlyAmount", e.target.value)}
              />
              <Input
                label="Agreed annual amount (₹)"
                type="number"
                min={0}
                value={form.agreedAnnualAmount}
                onChange={(e) => set("agreedAnnualAmount", e.target.value)}
              />
              <Input
                label="Setup fee (₹)"
                type="number"
                min={0}
                value={form.setupFee}
                onChange={(e) => set("setupFee", e.target.value)}
              />
              <Input
                label="Warranty terms"
                value={form.warrantyTerms}
                onChange={(e) => set("warrantyTerms", e.target.value)}
              />
            </div>
            <label className={LABEL} htmlFor="includedDevices">
              Included devices — one per line: Name | Model | Quantity
            </label>
            <textarea
              id="includedDevices"
              rows={3}
              className={FIELD}
              value={form.includedDevices}
              onChange={(e) => set("includedDevices", e.target.value)}
              placeholder="Front Desk Workstation | Model X | 1"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Installation scope"
                value={form.installationScope}
                onChange={(e) => set("installationScope", e.target.value)}
              />
              <Input
                label="Third-party charges note"
                value={form.thirdPartyChargesNote}
                onChange={(e) => set("thirdPartyChargesNote", e.target.value)}
              />
            </div>
            <Input
              label="Tax note"
              value={form.taxNote}
              onChange={(e) => set("taxNote", e.target.value)}
            />
          </section>
        )}

        <section className="space-y-3">
          <h4 className="text-brand-900 text-sm font-bold">
            5. How is payment collected?
          </h4>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                key: "CASHFREE",
                title: "Cashfree link",
                desc: "Generate a link for the owner to pay online.",
              },
              {
                key: "OFFLINE",
                title: "Offline / manual",
                desc: "Owner paid Super Admin directly by cash, UPI or bank transfer.",
              },
              {
                key: "DIRECT",
                title: "No payment",
                desc: "Activate directly (trial or internal use).",
              },
            ].map((option) => (
              <label
                key={option.key}
                className={`cursor-pointer rounded-xl border p-3 text-sm ${
                  form.paymentMethod === option.key
                    ? "border-sky-500 bg-sky-50"
                    : "border-slate-200"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  className="mr-2"
                  checked={form.paymentMethod === option.key}
                  onChange={() => set("paymentMethod", option.key)}
                />
                <strong>{option.title}</strong>
                <span className="text-brand-500 mt-1 block text-xs">
                  {option.desc}
                </span>
              </label>
            ))}
          </div>

          {form.paymentMethod === "OFFLINE" && (
            <div className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
              <Input
                label="Transaction ID / reference *"
                value={form.transactionId}
                onChange={(e) => set("transactionId", e.target.value)}
                placeholder="e.g. UPI ref / bank UTR / cash receipt no."
              />
              <Select
                id="paymentNotes"
                label="Payment mode"
                value={form.paymentNotes}
                onChange={(e) => set("paymentNotes", e.target.value)}
              >
                <option value="">Select mode</option>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Online (recorded manually)">
                  Online (recorded manually)
                </option>
              </Select>
              <Input
                label="Amount received (₹)"
                type="number"
                min={0}
                value={form.agreedMonthlyAmount}
                onChange={(e) => set("agreedMonthlyAmount", e.target.value)}
              />
              <Input
                label="Notes"
                value={form.paymentNotesDetail || ""}
                onChange={(e) => set("paymentNotesDetail", e.target.value)}
                placeholder="Any additional context"
              />
            </div>
          )}
        </section>

        <div className="flex items-center justify-end gap-3 border-t pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            icon={isSaving ? Loader2 : CheckCircle2}
          >
            {isSaving ? "Saving…" : "Save & Continue"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
