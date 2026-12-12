import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import {
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  Loader2,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { api, subscriptionsApi } from "@hotelos/api";
import {
  useMutation,
  useQuery,
  useQueryClient,
  queryKeys,
} from "@hotelos/query";
import { Header } from "@hotelos/ui/components";

function UsageMeter({ label, used = 0, max }) {
  const isUnlimited = max === null || max === undefined;
  const pct =
    isUnlimited || max === 0
      ? 0
      : Math.min(100, Math.round((used / max) * 100));
  const isWarning = !isUnlimited && pct >= 80 && pct < 100;
  const isFull = !isUnlimited && used >= max;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
        <span>{label}</span>
        <span
          className={
            isFull
              ? "text-rose-600"
              : isWarning
                ? "text-amber-600"
                : "text-slate-900"
          }
        >
          {used} / {isUnlimited ? "Unlimited" : max}
        </span>
      </div>
      {!isUnlimited && (
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full transition-all ${
              isFull
                ? "bg-rose-500"
                : isWarning
                  ? "bg-amber-500"
                  : "bg-emerald-600"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function daysLabel(days) {
  if (typeof days !== "number") return "—";
  if (days < 0)
    return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`;
  if (days === 0) return "today";
  return `${days} day${days === 1 ? "" : "s"}`;
}

export default function BillingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const { data: subData, isLoading } = useQuery({
    queryKey: queryKeys.subscriptions.me(),
    queryFn: () => subscriptionsApi.fetchMySubscription(),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: queryKeys.subscriptions.myInvoices(),
    queryFn: () => subscriptionsApi.fetchMySubscriptionInvoices(),
  });

  const { data: billingSettingsRes } = useQuery({
    queryKey: ["billing-settings"],
    queryFn: () => api.get("/api/v1/billing/settings", { auth: true }),
  });

  const entitlements = subData?.entitlements;
  const availablePlans = subData?.availablePlans || [];
  const pendingInvoice = subData?.pendingInvoice;

  const pmsPlans = useMemo(
    () => availablePlans.filter((p) => p.businessType === "HOTEL"),
    [availablePlans],
  );
  const posPlans = useMemo(
    () => availablePlans.filter((p) => p.businessType === "RESTAURANT"),
    [availablePlans],
  );

  const planLabel = (code) =>
    [...pmsPlans, ...posPlans].find((p) => p.code === code)?.name ||
    code ||
    "—";

  // Plan Upgrade / Checkout state
  const [selectedPms, setSelectedPms] = useState("");
  const [selectedPos, setSelectedPos] = useState("");
  const [posOutlets, setPosOutlets] = useState(1);
  const [billingCycle, setBillingCycle] = useState("MONTHLY");
  const [offerCode, setOfferCode] = useState("");
  const [quote, setQuote] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [verifyBanner, setVerifyBanner] = useState("");
  const [intent, setIntent] = useState("NEW");
  const [lockedFeature, setLockedFeature] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [lastAttempt, setLastAttempt] = useState(null);
  const [retryMessage, setRetryMessage] = useState("");

  // Per-hotel internal payment gateway settings
  const [pgForm, setPgForm] = useState({
    gateway: "NONE",
    cashfreeAppId: "",
    cashfreeSecretKey: "",
    cashfreeEnv: "sandbox",
    razorpayKeyId: "",
    razorpayKeySecret: "",
  });
  const [pgSavedMsg, setPgSavedMsg] = useState("");

  useEffect(() => {
    if (entitlements) {
      setSelectedPms(entitlements.pmsPlan?.code || "");
      setSelectedPos(entitlements.posPlan?.code || "");
      setPosOutlets(entitlements.posOutletCount || 1);
      if (entitlements.status === "ACTIVE" || entitlements.status === "TRIAL") {
        setIntent((current) =>
          current === "NEW" || current === "RENEW" ? "EXTEND" : current,
        );
      } else if (entitlements.status === "PENDING_PAYMENT") {
        setIntent("NEW");
      } else {
        setIntent("RENEW");
      }
    }
  }, [entitlements]);

  // Sidebar upgrade links land here with the feature they want unlocked.
  useEffect(() => {
    const feature = searchParams.get("feature");
    if (feature && searchParams.get("intent") === "UPGRADE") {
      setLockedFeature(feature);
      setIntent("UPGRADE");
    }
  }, [searchParams]);

  useEffect(() => {
    const ps = billingSettingsRes?.data?.paymentSettings;
    if (ps) {
      setPgForm({
        gateway: ps.gateway || "NONE",
        cashfreeAppId: ps.cashfreeAppId || "",
        cashfreeSecretKey: ps.cashfreeSecretKey || "",
        cashfreeEnv: ps.cashfreeEnv || "sandbox",
        razorpayKeyId: ps.razorpayKeyId || "",
        razorpayKeySecret: ps.razorpayKeySecret || "",
      });
    }
  }, [billingSettingsRes]);

  // Handle Cashfree return_url verification (?cf_order_id=...&invoice_id=...)
  useEffect(() => {
    const cfOrderId = searchParams.get("cf_order_id");
    const invoiceId = searchParams.get("invoice_id");
    if (!cfOrderId) return;

    (async () => {
      try {
        await subscriptionsApi.verifySubscriptionPayment({
          cfOrderId,
          ...(invoiceId ? { invoiceId } : {}),
        });
        setVerifyBanner("Subscription payment verified and plan activated!");
        setIntent((current) => (current === "DOWNGRADE" ? "EXTEND" : current));
        queryClient.invalidateQueries({
          queryKey: queryKeys.subscriptions.all,
        });
      } catch (err) {
        setCheckoutError(err?.message || "Could not verify Cashfree payment");
      } finally {
        setSearchParams({}, { replace: true });
      }
    })();
  }, [searchParams, setSearchParams, queryClient]);

  const previewQuote = async () => {
    setCheckoutError("");
    try {
      const q = await subscriptionsApi.validateSubscriptionOffer({
        pmsPlanCode: selectedPms || null,
        posPlanCode: selectedPos || null,
        posOutletCount: selectedPos ? Number(posOutlets || 1) : 0,
        billingCycle,
        offerCode: offerCode.trim() || undefined,
        intent,
      });
      setQuote(q);
    } catch (err) {
      setQuote(null);
      setCheckoutError(err?.message || "Failed to calculate quote");
    }
  };

  const verifyExistingPayment = async (attempt, silent = false) => {
    if (!attempt) return false;
    let verified = false;
    for (let i = 0; i < 5 && !verified; i += 1) {
      try {
        await subscriptionsApi.verifySubscriptionPayment({
          cfOrderId: attempt.orderId,
          invoiceId: attempt.invoiceId,
        });
        verified = true;
      } catch (verifyErr) {
        if (i === 4) {
          if (!silent) {
            setCheckoutError(
              `Payment is still processing (${verifyErr?.message || "not completed"}). Use “Retry verification” in a moment — do not start a new payment.`,
            );
          }
          return false;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
    if (verified) {
      setVerifyBanner("Payment successful! Your subscription is now active.");
      setCheckoutError("");
      setRetryMessage("");
      setLastAttempt(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
    }
    return verified;
  };

  const launchCashfreeCheckout = async (payload) => {
    if (checkoutBusy) return;
    setCheckoutError("");
    setVerifyBanner("");
    setRetryMessage("");
    setCheckoutBusy(true);
    try {
      const res = await subscriptionsApi.createSubscriptionCheckout(payload);
      queryClient.invalidateQueries({
        queryKey: queryKeys.subscriptions.myInvoices(),
      });
      const { paymentSessionId, environment, orderId } = res.cashfree || {};
      const attempt = { orderId, invoiceId: res.invoice?._id };
      setLastAttempt(attempt);
      if (!paymentSessionId || !window.Cashfree) {
        throw new Error(
          "Cashfree SDK failed to load. Please refresh and try again.",
        );
      }
      const cashfree = window.Cashfree({
        mode: environment === "production" ? "production" : "sandbox",
      });
      const result = await cashfree.checkout({
        paymentSessionId,
        redirectTarget: "_modal",
      });
      if (result?.error) {
        const message = String(result.error.message || "");
        const cancelled = /cancel|dismiss|close|abort/i.test(message);
        setCheckoutError(
          cancelled
            ? "You cancelled the payment. Your subscription is unchanged — retry the same payment or use another method."
            : `Payment failed: ${message || "gateway error"}. Retry the same payment or use another method.`,
        );
        setRetryMessage(
          "No new invoice was created. Retry verification of this payment.",
        );
        return;
      }
      await verifyExistingPayment(attempt);
    } catch (err) {
      setCheckoutError(err?.message || "Cashfree checkout failed");
    } finally {
      setCheckoutBusy(false);
    }
  };

  const saveGatewayMutation = useMutation({
    mutationFn: (paymentSettings) =>
      api.patch(
        "/api/v1/billing/settings",
        { paymentSettings },
        { auth: true },
      ),
    onSuccess: () => {
      setPgSavedMsg("Property payment gateway settings saved securely.");
      queryClient.invalidateQueries({ queryKey: ["billing-settings"] });
    },
    onError: (err) => {
      setCheckoutError(
        `Could not save gateway settings: ${err?.message || err}`,
      );
    },
  });

  const cancelQueuedDowngradeMutation = useMutation({
    mutationFn: () => subscriptionsApi.cancelMyQueuedDowngrade(),
    onSuccess: () => {
      setCheckoutError("");
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all });
    },
    onError: (err) => {
      setCheckoutError(
        `Could not cancel the queued downgrade: ${err?.message || err}`,
      );
    },
  });

  const handleDownloadPdf = async (invoiceId, invoiceNumber) => {
    try {
      const blob =
        await subscriptionsApi.downloadSubscriptionInvoicePdf(invoiceId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${invoiceNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setCheckoutError(`Invoice download failed: ${err?.message || err}`);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-background-50 flex min-w-0 flex-1 flex-col">
        <Header
          pageTitle="Subscription, Billing & Payment Gateways"
          pageDescription="Loading subscription & billing..."
        />
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="mr-2 animate-spin" size={20} /> Loading
          subscription & billing...
        </div>
      </div>
    );
  }

  const subStatus = entitlements?.status;
  const isPendingPayment = subStatus === "PENDING_PAYMENT";
  const isActivePlan = subStatus === "ACTIVE" || subStatus === "TRIAL";
  const isInGrace = Boolean(entitlements?.isInGrace) || subStatus === "GRACE";
  const daysRemaining = entitlements?.daysRemaining;
  const graceEndsAt = entitlements?.graceEndsAt;
  const queuedPlan = entitlements?.queuedPlan;
  const needsAttention = ["EXPIRED", "SUSPENDED", "CANCELLED"].includes(
    subStatus,
  );
  const isCountdown =
    !isPendingPayment &&
    !needsAttention &&
    (isInGrace ||
      entitlements?.expiringSoon === true ||
      (typeof daysRemaining === "number" &&
        daysRemaining >= 0 &&
        daysRemaining <= 14));

  const checkoutPayload = {
    pmsPlanCode: selectedPms || null,
    posPlanCode: selectedPos || null,
    posOutletCount: selectedPos ? Number(posOutlets || 1) : 0,
    billingCycle,
    offerCode: offerCode.trim() || null,
    intent,
  };

  const handleCheckout = () => {
    if (intent === "DOWNGRADE") {
      const confirmed = window.confirm(
        "Confirm Downgrade plan:\n\n" +
          "• Starts at the end of your current paid period.\n" +
          "• No refund or credit for unused time.\n" +
          "• Your current features stay until then.\n\n" +
          "Continue to payment?",
      );
      if (!confirmed) return;
    }
    launchCashfreeCheckout(checkoutPayload);
  };

  const handleRenew = () => {
    setIntent(isPendingPayment ? "NEW" : "RENEW");
    setCheckoutError("");
    document
      .getElementById(
        isPendingPayment && pendingInvoice
          ? "pending-invoice"
          : "subscription-checkout",
      )
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const heading = isPendingPayment
    ? "Complete Your Subscription Payment"
    : needsAttention
      ? `Renew Your Subscription (${subStatus})`
      : isInGrace
        ? "Subscription in Grace Period"
        : "Subscription, Billing & Payment Gateways";
  const description =
    needsAttention || isPendingPayment
      ? "Your property needs attention. Renewal and billing stay available here while other modules are paused."
      : "Manage your HotelOS subscription plan via Cashfree, download GST invoices, and configure guest payment gateways.";

  return (
    <div className="bg-background-50 flex min-w-0 flex-1 flex-col">
      <Header pageTitle={heading} pageDescription={description} />
      <div className="mx-auto w-full max-w-6xl space-y-8 p-6">
        {subStatus && (
          <p className="text-xs font-medium text-slate-500">
            Status:{" "}
            <span className="font-semibold text-slate-700">{subStatus}</span>
            {typeof daysRemaining === "number" && (
              <span>
                {" • "}
                {daysRemaining >= 0
                  ? `${daysLabel(daysRemaining)} remaining`
                  : `Expired ${daysLabel(daysRemaining)}`}
              </span>
            )}
            {isInGrace && graceEndsAt && (
              <span> • Grace until {formatDate(graceEndsAt)}</span>
            )}
          </p>
        )}

        {verifyBanner && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 size={18} /> {verifyBanner}
          </div>
        )}

        {checkoutError && (
          <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} /> {checkoutError}
            </div>
            {retryMessage && (
              <p className="text-xs font-normal text-rose-700">
                {retryMessage}
              </p>
            )}
            {lastAttempt?.orderId && (
              <button
                type="button"
                disabled={checkoutBusy}
                onClick={() => verifyExistingPayment(lastAttempt)}
                className="rounded-lg bg-rose-800 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                {checkoutBusy
                  ? "Checking…"
                  : "Retry verification (no new charge)"}
              </button>
            )}
          </div>
        )}

        {/* 14-day countdown / grace / expired status banner */}
        {(isCountdown || needsAttention || isPendingPayment) && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5"
          >
            <div className="space-y-1 text-sm text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <Clock3 size={17} />
                {isPendingPayment
                  ? "Payment pending — finish checkout to restore full access"
                  : needsAttention
                    ? `Subscription ${String(subStatus).toLowerCase()} — renew to restore access`
                    : isInGrace
                      ? "Grace period active — renew to avoid losing access"
                      : "Your subscription expires soon"}
              </div>
              <div className="text-xs font-medium text-amber-800">
                {isInGrace && graceEndsAt ? (
                  <>Grace access ends {formatDate(graceEndsAt)}. </>
                ) : null}
                {typeof daysRemaining === "number" && (
                  <>
                    {daysRemaining >= 0
                      ? `${daysLabel(daysRemaining)} remaining in your current term. `
                      : `Your term ended ${daysLabel(daysRemaining)}. `}
                  </>
                )}
                {entitlements?.ownerContact?.email
                  ? `Questions? Contact ${entitlements.ownerContact.name || "the owner"} at ${entitlements.ownerContact.email}.`
                  : "Only Billing remains available until renewal."}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRenew}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
            >
              <CreditCard size={16} /> Renew now
            </button>
          </div>
        )}

        {/* Queued downgrade details */}
        {queuedPlan && (
          <div className="space-y-2 rounded-2xl border border-violet-200 bg-violet-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-violet-900">
                <ArrowDownRight size={17} /> Downgrade queued
              </h2>
              {entitlements?.hotelId && (
                <button
                  type="button"
                  disabled={cancelQueuedDowngradeMutation.isPending}
                  onClick={() => cancelQueuedDowngradeMutation.mutate()}
                  className="rounded-lg border border-violet-300 px-3 py-1 text-xs font-semibold text-violet-900 hover:bg-violet-100 disabled:opacity-60"
                >
                  {cancelQueuedDowngradeMutation.isPending
                    ? "Cancelling…"
                    : "Cancel queued downgrade"}
                </button>
              )}
            </div>
            <p className="text-xs leading-relaxed text-violet-800">
              Your downgrade to{" "}
              <strong>
                {[
                  planLabel(queuedPlan.pmsPlanCode),
                  planLabel(queuedPlan.posPlanCode),
                ]
                  .filter((name) => name && name !== "—")
                  .join(" + ") || "the selected plan"}
              </strong>{" "}
              starts at the end of your current paid period (
              {formatDate(queuedPlan.effectiveFrom)}). Your current features
              stay active until then.
            </p>
            <p className="text-[11px] text-violet-700">
              {queuedPlan.billingCycle} billing
              {Number(queuedPlan.posOutletCount) > 0
                ? ` • ${queuedPlan.posOutletCount} POS outlet(s)`
                : ""}
              {queuedPlan.invoiceId ? ` • Invoice ${queuedPlan.invoiceId}` : ""}
            </p>
          </div>
        )}

        {/* Pending Invoice Callout */}
        {pendingInvoice && (
          <div
            id="pending-invoice"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5"
          >
            <div>
              <div className="text-sm font-bold text-amber-900">
                Pending Subscription Invoice: {pendingInvoice.invoiceNumber}
              </div>
              <div className="text-xs text-amber-800">
                Amount Due: ₹
                {Number(pendingInvoice.totalAmount).toLocaleString("en-IN")}{" "}
                (incl. 18% GST)
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                // Reuse the existing attempt instead of creating another invoice.
                if (lastAttempt?.invoiceId === pendingInvoice._id) {
                  verifyExistingPayment(lastAttempt);
                } else {
                  launchCashfreeCheckout({ invoiceId: pendingInvoice._id });
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
            >
              <CreditCard size={16} /> Complete Payment via Cashfree
            </button>
          </div>
        )}

        {/* Current Plan & Usage */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                {isActivePlan
                  ? "Current Subscription"
                  : isPendingPayment
                    ? "Payment Pending"
                    : "Subscription Needs Attention"}
              </span>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {[entitlements?.pmsPlan?.name, entitlements?.posPlan?.name]
                  .filter(Boolean)
                  .join(" + ") || "No Active Plan"}
              </h2>
              <p className="text-xs text-slate-500">
                Status:{" "}
                <span className="font-semibold">{entitlements?.status}</span> •
                Cycle: {entitlements?.billingCycle} •{" "}
                {entitlements?.devicesIncluded
                  ? "Nexus (With Devices)"
                  : "HotelOS (Without Devices)"}
                {entitlements?.endDate &&
                  ` • Valid until ${formatDate(entitlements.endDate)}`}
              </p>
              {(typeof daysRemaining === "number" || isInGrace) && (
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {typeof daysRemaining === "number" && (
                    <span>
                      {daysRemaining >= 0
                        ? `${daysLabel(daysRemaining)} remaining`
                        : `Expired ${daysLabel(daysRemaining)}`}
                    </span>
                  )}
                  {isInGrace && graceEndsAt && (
                    <span> • Grace access until {formatDate(graceEndsAt)}</span>
                  )}
                </p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                To cancel or pause your subscription, please contact your Super
                Admin or Omnivera support.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <UsageMeter
              label="Rooms"
              used={entitlements?.usage?.rooms}
              max={entitlements?.limits?.maxRooms}
            />
            <UsageMeter
              label="POS Outlets"
              used={entitlements?.usage?.outlets}
              max={entitlements?.limits?.maxOutlets}
            />
            <UsageMeter
              label="Staff & Users"
              used={entitlements?.usage?.users}
              max={entitlements?.limits?.maxUsers}
            />
          </div>
        </div>

        {/* Extend / Upgrade / Downgrade / Renew (Cashfree Checkout) */}
        {(!isPendingPayment || !pendingInvoice) && (
          <div
            id="subscription-checkout"
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            {lockedFeature && (
              <p className="rounded-lg bg-sky-50 p-3 text-xs text-sky-800">
                Unlock <strong>{lockedFeature.replaceAll("_", " ")}</strong>:
                included in higher HotelOS plans and all Nexus plans. Choose an
                upgraded plan below to enable it.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-emerald-700" />
                <h2 className="text-lg font-bold text-slate-900">
                  {isActivePlan
                    ? "Extend, Upgrade or Downgrade Plan"
                    : "Renew Subscription"}{" "}
                  (Cashfree Checkout)
                </h2>
              </div>
              {isActivePlan && (
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIntent("EXTEND");
                      setSelectedPms(entitlements?.pmsPlan?.code || "");
                      setSelectedPos(entitlements?.posPlan?.code || "");
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      intent === "EXTEND"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Extend current plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntent("UPGRADE")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      intent === "UPGRADE"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Upgrade plan
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(queuedPlan)}
                    title={
                      queuedPlan
                        ? "Only one downgrade can be queued at a time"
                        : "Move to a cheaper plan at your current expiry"
                    }
                    onClick={() => {
                      setIntent("DOWNGRADE");
                      setSelectedPms(entitlements?.pmsPlan?.code || "");
                      setSelectedPos(entitlements?.posPlan?.code || "");
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                      intent === "DOWNGRADE"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600"
                    }`}
                  >
                    Downgrade plan
                  </button>
                </div>
              )}
            </div>
            {intent === "EXTEND" && isActivePlan && (
              <p className="rounded-lg bg-sky-50 p-3 text-xs text-sky-800">
                Extending keeps your current plans. The new term starts after
                your current expiry (
                {entitlements?.endDate
                  ? new Date(entitlements.endDate).toLocaleDateString("en-IN")
                  : "—"}
                ) and is charged in full.
              </p>
            )}
            {intent === "UPGRADE" && isActivePlan && (
              <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
                Upgrading starts immediately. Credit for the unused part of your
                current period is applied before GST.
              </p>
            )}
            {intent === "DOWNGRADE" && isActivePlan && (
              <p className="space-y-1 rounded-lg bg-violet-50 p-3 text-xs text-violet-800">
                <span className="block font-semibold">Downgrade plan</span>
                <span className="block">
                  Your cheaper plan starts at the end of your current paid
                  period ({formatDate(entitlements?.endDate)}). There is no
                  refund or credit for unused time, and your current features
                  stay until then. Only cheaper plans can be selected, and only
                  one downgrade can be queued at a time.
                </span>
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Hotel PMS Plan
                </label>
                <select
                  value={selectedPms}
                  disabled={intent === "EXTEND" && isActivePlan}
                  onChange={(e) => setSelectedPms(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="">Select a PMS plan</option>
                  {pmsPlans.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} (₹{p.monthlyPrice}/mo)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Restaurant POS Plan
                </label>
                <select
                  value={selectedPos}
                  disabled={intent === "EXTEND" && isActivePlan}
                  onChange={(e) => setSelectedPos(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="">Select a POS plan</option>
                  {posPlans.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} (₹{p.monthlyPrice}/outlet/mo)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Billing Cycle
                </label>
                <select
                  value={billingCycle}
                  onChange={(e) => setBillingCycle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="ANNUAL">Annual (20% Off PMS)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  POS Outlets
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="e.g. 2"
                  disabled={
                    !selectedPos || (intent === "EXTEND" && isActivePlan)
                  }
                  value={posOutlets}
                  onChange={(e) => setPosOutlets(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="w-56">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Promo / Offer Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. WELCOME20"
                  value={offerCode}
                  onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase"
                />
              </div>
              <button
                type="button"
                onClick={previewQuote}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Tag size={15} /> Preview Total
              </button>
              <button
                type="button"
                disabled={checkoutBusy}
                onClick={handleCheckout}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <CreditCard size={16} />
                {checkoutBusy
                  ? "Processing…"
                  : intent === "EXTEND"
                    ? "Pay to Extend"
                    : intent === "UPGRADE"
                      ? "Pay to Upgrade"
                      : intent === "DOWNGRADE"
                        ? "Pay to Downgrade"
                        : "Pay with Cashfree"}
              </button>
            </div>

            {quote && (
              <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                {quote.lineItems?.map((li, i) => (
                  <div key={i} className="flex justify-between text-slate-700">
                    <span>{li.description}</span>
                    <span>₹{Number(li.amount).toLocaleString("en-IN")}</span>
                  </div>
                ))}
                {quote.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({quote.offerCode})</span>
                    <span>-₹{quote.discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>GST ({quote.gstPercent}%)</span>
                  <span>₹{quote.gstAmount}</span>
                </div>
                <div className="flex justify-between border-t pt-2 font-bold text-slate-900">
                  <span>Total Payable</span>
                  <span>
                    ₹{Number(quote.totalAmount).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Per-Hotel Guest/Restaurant Internal Payment Gateway */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-slate-800" />
            <h2 className="text-lg font-bold text-slate-900">
              Guest & Dining Online Payment Gateway (Property-Specific)
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Configure Cashfree or Razorpay for your guests&apos; in-room &amp;
            table food orders. If set to None, online payment options are hidden
            from guests.
          </p>

          {pgSavedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              {pgSavedMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Active Gateway
              </label>
              <select
                value={pgForm.gateway}
                onChange={(e) =>
                  setPgForm({ ...pgForm, gateway: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="NONE">None (Cash / Pay Later Only)</option>
                <option value="CASHFREE">Cashfree</option>
                <option value="RAZORPAY">Razorpay</option>
              </select>
            </div>
          </div>

          {pgForm.gateway === "CASHFREE" && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Cashfree App ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. TEST1234567890"
                  value={pgForm.cashfreeAppId}
                  onChange={(e) =>
                    setPgForm({ ...pgForm, cashfreeAppId: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Cashfree Secret Key
                </label>
                <input
                  type="password"
                  placeholder="••••••••••••••••"
                  value={pgForm.cashfreeSecretKey}
                  onChange={(e) =>
                    setPgForm({ ...pgForm, cashfreeSecretKey: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Environment
                </label>
                <select
                  value={pgForm.cashfreeEnv}
                  onChange={(e) =>
                    setPgForm({ ...pgForm, cashfreeEnv: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="sandbox">Sandbox</option>
                  <option value="production">Production</option>
                </select>
              </div>
            </div>
          )}

          {pgForm.gateway === "RAZORPAY" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Razorpay Key ID
                </label>
                <input
                  type="text"
                  placeholder="rzp_live_1234567890"
                  value={pgForm.razorpayKeyId}
                  onChange={(e) =>
                    setPgForm({ ...pgForm, razorpayKeyId: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Razorpay Key Secret
                </label>
                <input
                  type="password"
                  placeholder="••••••••••••••••"
                  value={pgForm.razorpayKeySecret}
                  onChange={(e) =>
                    setPgForm({ ...pgForm, razorpayKeySecret: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saveGatewayMutation.isPending}
              onClick={() => saveGatewayMutation.mutate(pgForm)}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {saveGatewayMutation.isPending
                ? "Saving..."
                : "Save Payment Settings"}
            </button>
          </div>
        </div>

        {/* Invoices History */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            Subscription Invoices
          </h2>
          {invoices.length === 0 ? (
            <p className="text-sm text-slate-500">
              No subscription invoices yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="py-2">Invoice #</th>
                    <th className="py-2">Plans</th>
                    <th className="py-2">Amount</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv._id}>
                      <td className="py-3 font-mono text-xs font-semibold">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3 text-xs">
                        {[inv.pmsPlanCode, inv.posPlanCode]
                          .filter(Boolean)
                          .join(" + ")}
                      </td>
                      <td className="py-3 font-semibold">
                        ₹{Number(inv.totalAmount).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-xs font-semibold">
                        {inv.status}
                      </td>
                      <td className="space-x-2 py-3 text-right">
                        {inv.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => {
                              if (lastAttempt?.invoiceId === inv._id) {
                                verifyExistingPayment(lastAttempt);
                              } else {
                                launchCashfreeCheckout({ invoiceId: inv._id });
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Pay Now
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadPdf(inv._id, inv.invoiceNumber)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                        >
                          <Download size={13} /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
