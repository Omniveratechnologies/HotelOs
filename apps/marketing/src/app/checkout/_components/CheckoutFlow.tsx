"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building,
  Check,
  CircleCheck,
  CreditCard,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Plus,
  ShieldCheck,
  Trash,
  UtensilsCrossed,
} from "lucide-react";
import {
  ALLOWED_PLAN_CODES,
  FALLBACK_PLANS,
  PMS_PLAN_CODES,
  POS_PLAN_CODE,
  buildCart,
  emptyOwner,
  emptyProperty,
  formatGrace,
  money,
  parsePlanQuery,
  passwordStrength,
  planName,
  readJson,
  validateOwner,
  validateProperty,
  validateSelections,
  type BillingCycle,
  type BusinessType,
  type CheckoutResponse,
  type OwnerDraft,
  type PlanInfo,
  type PlanSelection,
  type PropertyDraft,
  type Quote,
} from "../_lib/checkout";
import {
  isPaymentCancelled,
  openCashfreeCheckout,
  paymentErrorText,
  type CashfreeCheckoutResult,
} from "../_lib/cashfree";
import {
  Banner,
  InputField,
  SelectField,
  StepHeading,
  TextareaField,
} from "./FormControls";

const STEPS = ["Choose plans", "Your details", "Review & confirm", "Payment"];

const STORAGE_KEY = "hotelos-checkout-draft";

function loadDraft() {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveDraft(draft: {
  step: number;
  cycle: BillingCycle;
  plans: Record<string, PlanInfo>;
  selections: PlanSelection[];
  properties: PropertyDraft[];
  owner: OwnerDraft;
  offerCode: string;
  terms: boolean;
}) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore quota errors — draft persistence is best-effort.
  }
}

function clearDraft() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors.
  }
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";
const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-brand-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50 " +
  focusRing;
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-surface-300 bg-white px-5 py-3 text-sm font-semibold text-brand-800 transition hover:bg-surface-100 disabled:opacity-50 " +
  focusRing;
const cardClass =
  "rounded-2xl border border-surface-200 bg-white p-6 shadow-xs";

function Stepper({ current }: { current: number }) {
  return (
    <nav aria-label="Checkout progress" className="mb-8">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-3 sm:gap-x-4">
        {STEPS.map((label, index) => {
          const number = index + 1;
          const active = number === current;
          const done = number < current;
          return (
            <li key={label} className="flex items-center gap-2 sm:gap-4">
              <div className="flex items-center gap-2">
                <span
                  aria-current={active ? "step" : undefined}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    active
                      ? "bg-brand-900 text-white"
                      : done
                        ? "bg-primary-500 text-brand-950"
                        : "border-surface-300 text-surface-600 border bg-white"
                  }`}
                >
                  {done ? <Check size={16} aria-hidden="true" /> : number}
                </span>
                <span
                  className={`hidden text-xs font-semibold sm:inline ${
                    active ? "text-brand-900" : "text-surface-600"
                  }`}
                >
                  {label}
                </span>
              </div>
              {number < STEPS.length && (
                <span className="bg-surface-300 hidden h-px w-6 sm:inline-block lg:w-10" />
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-brand-800 mt-2 text-xs font-semibold sm:hidden">
        Step {current} of 4 — {STEPS[current - 1]}
      </p>
    </nav>
  );
}

function OrderSummary({
  quote,
  loading,
  error,
  cycle,
  cycleLabel,
  offerCode,
  fallbackPrices,
}: {
  quote: Quote | null;
  loading: boolean;
  error: string | null;
  cycle: BillingCycle;
  cycleLabel: string;
  offerCode: string;
  fallbackPrices: boolean;
}) {
  return (
    <aside
      aria-label="Order summary"
      className="border-surface-200 rounded-2xl border bg-white p-6 shadow-xs lg:sticky lg:top-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-brand-900 text-lg font-bold">Order summary</h2>
        <span className="bg-background-100 text-brand-800 rounded-full px-2.5 py-1 text-[11px] font-semibold">
          {cycleLabel}
        </span>
      </div>

      {offerCode.trim() && (
        <p className="text-brand-700 mt-2 text-xs">
          Offer code:{" "}
          <span className="font-semibold">
            {offerCode.trim().toUpperCase()}
          </span>
        </p>
      )}

      <div className="border-surface-200 mt-4 space-y-3 border-t pt-4">
        {loading && !quote && (
          <p className="text-brand-700 flex items-center gap-2 text-sm">
            <LoaderCircle
              size={16}
              className="animate-spin"
              aria-hidden="true"
            />
            Calculating your price…
          </p>
        )}
        {error && <Banner tone="error">{error}</Banner>}
        {quote?.lineItems.map((item) => (
          <div
            key={`${item.planCode}-${item.description}-${item.quantity}-${item.amount}`}
            className="flex items-start justify-between gap-3 text-sm"
          >
            <div className="min-w-0">
              <p className="text-brand-900 leading-snug font-medium">
                {item.description}
              </p>
              <p className="text-brand-700/60 text-xs">
                {item.quantity} × {money(item.unitPrice)}
              </p>
            </div>
            <span className="text-brand-900 shrink-0 font-semibold">
              {money(item.amount)}
            </span>
          </div>
        ))}
        {!loading && !error && !quote?.lineItems.length && (
          <p className="text-brand-700 text-sm">
            Select at least one plan to see pricing.
          </p>
        )}
      </div>

      {quote && (
        <div className="border-surface-200 mt-5 space-y-2 border-t pt-4 text-sm">
          <div className="text-brand-700 flex justify-between">
            <span>Subtotal</span>
            <span>{money(quote.subtotal)}</span>
          </div>
          {quote.discountAmount > 0 && (
            <div className="flex justify-between font-medium text-emerald-700">
              <span>Discount</span>
              <span>− {money(quote.discountAmount)}</span>
            </div>
          )}
          <div className="text-brand-700 flex justify-between">
            <span>GST ({quote.gstPercent}%)</span>
            <span>{money(quote.gstAmount)}</span>
          </div>
          <div className="text-brand-900 border-surface-200 mt-3 flex items-baseline justify-between border-t pt-4">
            <span className="font-bold">Total payable</span>
            <span className="text-2xl font-extrabold">
              {money(quote.totalAmount)}
            </span>
          </div>
          <p className="text-brand-700/60 text-xs">
            {cycle === "ANNUAL" ? "Billed once a year" : "Billed once a month"},
            inclusive of GST.
          </p>
        </div>
      )}

      <div className="bg-background-100 text-brand-800 mt-5 flex items-start gap-2 rounded-xl p-3 text-xs">
        <LockKeyhole size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Secured checkout via Cashfree. No auto-renew — you renew manually when
          your term ends.
        </p>
      </div>
      {fallbackPrices && (
        <p className="text-brand-700/60 mt-3 text-[11px]">
          Showing standard rates while live prices are unavailable. Final
          pricing is confirmed by the server.
        </p>
      )}
    </aside>
  );
}

export default function CheckoutFlow({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Unwrapped inside a Suspense boundary provided by the page so the static
  // shell can be prerendered under Cache Components.
  const query = use(searchParams);
  const initialPlans = Array.isArray(query.plan)
    ? query.plan
    : query.plan
      ? [query.plan]
      : [];
  const rawCycle = Array.isArray(query.cycle) ? query.cycle[0] : query.cycle;
  const initialCycle: BillingCycle =
    rawCycle?.toUpperCase() === "ANNUAL" ? "ANNUAL" : "MONTHLY";
  const initialSelection = parsePlanQuery(initialPlans);

  const router = useRouter();
  const saved = loadDraft();
  const [step, setStep] = useState(() => saved?.step ?? 1);
  const [cycle, setCycle] = useState<BillingCycle>(
    saved?.cycle ?? initialCycle,
  );
  const [plans, setPlans] = useState<Record<string, PlanInfo>>(FALLBACK_PLANS);
  const [fallbackPrices, setFallbackPrices] = useState(false);
  const [selections, setSelections] = useState<PlanSelection[]>(
    saved?.selections ?? [initialSelection],
  );
  const [properties, setProperties] = useState<PropertyDraft[]>(
    saved?.properties ??
      (() => [
        initialSelection.pmsPlanCode === null
          ? { ...emptyProperty(), businessType: "RESTAURANT" }
          : emptyProperty(),
      ])(),
  );
  const [owner, setOwner] = useState<OwnerDraft>(saved?.owner ?? emptyOwner);
  const [offerCode, setOfferCode] = useState(saved?.offerCode ?? "");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(saved?.terms ?? false);
  const [busy, setBusy] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null);

  // Persist draft to sessionStorage so returning users can resume where they
  // left off (identity resume). Only fields the user has filled in are saved;
  // the quote is always recalculated from selections.
  useEffect(() => {
    saveDraft({
      step,
      cycle,
      plans,
      selections,
      properties,
      owner,
      offerCode,
      terms,
    });
  }, [step, cycle, plans, selections, properties, owner, offerCode, terms]);

  // Clear draft once payment is complete so a resumed session doesn't reuse
  // a stale draft on the next checkout.
  useEffect(() => {
    if (checkout) clearDraft();
  }, [checkout]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/public-plans", { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (controller.signal.aborted) return;
        const live: Record<string, PlanInfo> = {};
        for (const plan of data?.plans ?? []) {
          if (
            typeof plan?.code === "string" &&
            ALLOWED_PLAN_CODES.includes(plan.code) &&
            plan.family === "HOTELOS" &&
            plan.pricingModel === "FIXED"
          ) {
            live[plan.code] = {
              code: plan.code,
              name: plan.name || FALLBACK_PLANS[plan.code].name,
              monthlyPrice: Number(plan.monthlyPrice),
              annualDiscountPercent: Number(plan.annualDiscountPercent || 0),
              graceDays: Number(
                plan.graceDays ?? FALLBACK_PLANS[plan.code].graceDays ?? 0,
              ),
            };
          }
        }
        if (Object.keys(live).length) {
          setPlans({ ...FALLBACK_PLANS, ...live });
          setFallbackPrices(false);
        } else {
          setFallbackPrices(true);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFallbackPrices(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    // Selection changes clear the stale quote in the update handlers; an
    // invalid selection simply has no quote to fetch here.
    if (validateSelections(selections)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError(null);
      try {
        const response = await fetch("/api/onboarding/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            buildCart(cycle, offerCode, selections, properties),
          ),
          signal: controller.signal,
          cache: "no-store",
        });
        const data = await readJson<{ quote: Quote }>(response);
        if (!controller.signal.aborted) setQuote(data.quote);
      } catch (error) {
        if (controller.signal.aborted) return;
        setQuote(null);
        setQuoteError(
          error instanceof Error
            ? error.message
            : "Unable to calculate pricing right now.",
        );
      } finally {
        if (!controller.signal.aborted) setQuoteLoading(false);
      }
    }, 350);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [cycle, offerCode, selections, properties]);

  const goTo = (nextStep: number) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateSelection = (index: number, patch: Partial<PlanSelection>) => {
    setSelections((current) =>
      current.map((selection, i) =>
        i === index ? { ...selection, ...patch } : selection,
      ),
    );
    // A POS-only property is a food outlet, so prefill the correct business type.
    const nextPms =
      patch.pmsPlanCode === undefined
        ? selections[index].pmsPlanCode
        : patch.pmsPlanCode;
    if (nextPms === null) {
      setProperties((current) =>
        current.map((property, i) =>
          i === index ? { ...property, businessType: "RESTAURANT" } : property,
        ),
      );
    }
    // The quote below is debounced; drop the old total immediately so it is
    // never shown for a selection the user has just changed.
    setQuote(null);
    setQuoteError(null);
    setQuoteLoading(false);
    setFormError(null);
  };

  const updateProperty = (
    index: number,
    key: keyof PropertyDraft,
    value: string | number,
  ) => {
    setProperties((current) =>
      current.map((property, i) =>
        i === index ? { ...property, [key]: value } : property,
      ),
    );
    setErrors((current) => {
      const next = { ...current };
      delete next[`p${index}.${key}`];
      return next;
    });
  };

  const updateOwner = (key: keyof OwnerDraft, value: string) => {
    setOwner((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const addProperty = () => {
    if (properties.length >= 5) return;
    setProperties((current) => [
      ...current,
      initialSelection.pmsPlanCode === null
        ? { ...emptyProperty(), businessType: "RESTAURANT" }
        : emptyProperty(),
    ]);
    setSelections((current) => [
      ...current,
      { ...initialSelection, outletCount: 1 },
    ]);
    setQuote(null);
    setQuoteError(null);
    setQuoteLoading(false);
  };

  const removeProperty = (index: number) => {
    if (properties.length <= 1) return;
    setProperties((current) => current.filter((_, i) => i !== index));
    setSelections((current) => current.filter((_, i) => i !== index));
    setQuote(null);
    setQuoteError(null);
    setQuoteLoading(false);
  };

  const continueFromPlans = () => {
    const selectionError = validateSelections(selections);
    if (selectionError) {
      setFormError(selectionError);
      return;
    }
    if (quoteError || !quote || quoteLoading) {
      setFormError(
        quoteError ?? "Please wait for your quote to finish calculating.",
      );
      return;
    }
    setFormError(null);
    goTo(2);
  };

  const continueFromDetails = () => {
    const nextErrors: Record<string, string> = { ...validateOwner(owner) };
    properties.forEach((property, index) => {
      const propertyErrors = validateProperty(property);
      Object.entries(propertyErrors).forEach(([key, message]) => {
        nextErrors[`p${index}.${key}`] = message;
      });
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setFormError("Please correct the highlighted fields before continuing.");
      return;
    }
    setFormError(null);
    goTo(3);
  };

  const startCheckout = async () => {
    if (!terms) {
      setFormError("You must accept the terms to continue.");
      return;
    }
    if (!quote) {
      setFormError("Your quote is still being prepared. Please try again.");
      return;
    }
    setBusy(true);
    setPaymentError(null);
    setFormError(null);
    try {
      const response = await fetch("/api/onboarding/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...buildCart(cycle, offerCode, selections, properties),
          owner,
          acceptTerms: true,
        }),
        cache: "no-store",
      });
      const data = await readJson<CheckoutResponse>(response);
      setCheckout(data);
      // Never keep the password in memory longer than the create request.
      setOwner((current) => ({
        ...current,
        password: "",
        confirmPassword: "",
      }));
      goTo(4);
    } catch (error) {
      setPaymentError(
        error instanceof Error
          ? error.message
          : "Checkout could not be started.",
      );
    } finally {
      setBusy(false);
    }
  };

  const settlePayment = async (
    checkoutData: CheckoutResponse,
    result?: CashfreeCheckoutResult,
  ) => {
    const cfOrderId = result?.orderId || checkoutData.orderId;
    try {
      await fetch(
        `/api/onboarding/checkout/${encodeURIComponent(checkoutData.token)}/verify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cfOrderId }),
          cache: "no-store",
        },
      );
    } catch {
      // The status page performs its own polling/verification as a fallback.
    }
    router.push(`/checkout/status/${checkoutData.token}`);
  };

  const pay = async () => {
    if (!checkout) return;
    setBusy(true);
    setPaymentError(null);
    try {
      const result = await openCashfreeCheckout(
        checkout.paymentSessionId,
        checkout.environment,
      );
      if (result?.error) {
        setPaymentError(
          isPaymentCancelled(result.error)
            ? "Payment was cancelled. You can retry from the status page."
            : paymentErrorText(result.error),
        );
      }
      await settlePayment(checkout, result);
    } catch (error) {
      if (isPaymentCancelled(error)) {
        setPaymentError(
          "Payment was cancelled. You can retry from the status page.",
        );
        await settlePayment(checkout);
      } else {
        setPaymentError(paymentErrorText(error));
      }
    } finally {
      setBusy(false);
    }
  };

  const summary = (
    <OrderSummary
      quote={quote}
      loading={quoteLoading}
      error={quoteError}
      cycle={cycle}
      cycleLabel={cycle === "ANNUAL" ? "Annual" : "Monthly"}
      offerCode={offerCode}
      fallbackPrices={fallbackPrices}
    />
  );

  return (
    <div className="bg-background-50 min-h-screen">
      <div className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-primary-700 text-xs font-bold tracking-widest uppercase">
              HotelOS self-serve checkout
            </span>
            <h1 className="text-brand-900 mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Set up your subscription
            </h1>
            <p className="text-brand-700/70 mt-2 max-w-2xl text-sm">
              Choose your plans, add your property details and pay securely.
              Your account is ready as soon as payment is confirmed.
            </p>
          </div>
          <Link
            href="/pricing"
            className="text-brand-800 hover:text-brand-950 text-xs font-semibold underline underline-offset-4"
          >
            Back to pricing
          </Link>
        </div>

        <Stepper current={step} />

        {formError && (
          <div className="mb-5 max-w-3xl">
            <Banner>{formError}</Banner>
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="min-w-0 space-y-6">
            {/* Step 1 — plans */}
            {step === 1 && (
              <section className={cardClass}>
                <StepHeading
                  step={1}
                  title="Choose your plans"
                  description="Select the HotelOS software plans for each property. Prices are confirmed live before payment."
                />

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div
                    className="border-surface-200 bg-background-100 inline-flex items-center rounded-full border p-1"
                    role="group"
                    aria-label="Billing cycle"
                  >
                    <button
                      type="button"
                      aria-pressed={cycle === "MONTHLY"}
                      onClick={() => setCycle("MONTHLY")}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                        cycle === "MONTHLY"
                          ? "text-brand-900 bg-white shadow-xs"
                          : "text-brand-700"
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      aria-pressed={cycle === "ANNUAL"}
                      onClick={() => setCycle("ANNUAL")}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                        cycle === "ANNUAL"
                          ? "bg-brand-900 text-white shadow-xs"
                          : "text-brand-700"
                      }`}
                    >
                      Annual — save 20% on PMS
                    </button>
                  </div>
                  <InputField
                    id="offerCode"
                    label="Offer code (optional)"
                    value={offerCode}
                    onChange={(value) => {
                      setOfferCode(value.toUpperCase());
                      setFormError(null);
                    }}
                    placeholder="e.g. WELCOME10"
                    maxLength={40}
                    className="w-full sm:w-56"
                  />
                </div>

                <div className="mt-7 space-y-4">
                  {properties.map((property, index) => {
                    const selection = selections[index];
                    const grace = Math.max(
                      0,
                      selection.pmsPlanCode
                        ? Number(plans[selection.pmsPlanCode]?.graceDays ?? 0)
                        : 0,
                      selection.posPlanCode
                        ? Number(plans[selection.posPlanCode]?.graceDays ?? 0)
                        : 0,
                    );
                    return (
                      <div
                        key={property.id}
                        className="border-surface-200 bg-surface-50 rounded-xl border p-5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-brand-900 flex items-center gap-2 text-sm font-bold">
                            <Building size={16} aria-hidden="true" /> Property{" "}
                            {index + 1}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeProperty(index)}
                            disabled={properties.length <= 1}
                            className="text-brand-700/70 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold hover:bg-white hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash size={14} aria-hidden="true" /> Remove
                          </button>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                          <SelectField
                            id={`pms-${index}`}
                            label="PMS plan (optional)"
                            value={selection.pmsPlanCode ?? ""}
                            onChange={(value) =>
                              updateSelection(index, {
                                pmsPlanCode: value || null,
                              })
                            }
                            options={[
                              { value: "", label: "No PMS plan" },
                              ...PMS_PLAN_CODES.map((code) => ({
                                value: code,
                                label: `${plans[code]?.name || planName(code, plans)} — ${money(
                                  plans[code]?.monthlyPrice ??
                                    FALLBACK_PLANS[code].monthlyPrice,
                                )}/mo`,
                              })),
                            ]}
                          />
                          <SelectField
                            id={`pos-${index}`}
                            label="POS plan (optional)"
                            value={selection.posPlanCode ?? ""}
                            onChange={(value) =>
                              updateSelection(index, {
                                posPlanCode: value || null,
                                outletCount: value
                                  ? selection.outletCount || 1
                                  : 1,
                              })
                            }
                            options={[
                              { value: "", label: "No POS plan" },
                              {
                                value: POS_PLAN_CODE,
                                label: `HotelOS POS — ${money(
                                  plans[POS_PLAN_CODE]?.monthlyPrice ??
                                    FALLBACK_PLANS[POS_PLAN_CODE].monthlyPrice,
                                )}/outlet/mo`,
                              },
                            ]}
                          />
                          <InputField
                            id={`outlets-${index}`}
                            label="POS outlets"
                            type="number"
                            min={1}
                            max={50}
                            value={selection.outletCount}
                            onChange={(value) =>
                              updateSelection(index, {
                                outletCount: Math.max(
                                  1,
                                  Math.min(50, Number(value) || 1),
                                ),
                              })
                            }
                            disabled={!selection.posPlanCode}
                            hint={
                              selection.posPlanCode
                                ? "1–50 outlets"
                                : "Select a POS plan first"
                            }
                          />
                        </div>

                        <div className="text-brand-700/70 mt-3 flex flex-wrap items-center gap-3 text-xs">
                          <span className="inline-flex items-center gap-1.5">
                            <UtensilsCrossed size={13} aria-hidden="true" />
                            {selection.posPlanCode
                              ? `${selection.outletCount} POS outlet${selection.outletCount > 1 ? "s" : ""} included`
                              : "Software-only, use your own hardware"}
                          </span>
                          {grace > 0 && (
                            <span className="inline-flex items-center gap-1.5">
                              <ShieldCheck size={13} aria-hidden="true" />
                              {formatGrace(grace)} grace after expiry
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={addProperty}
                  disabled={properties.length >= 5}
                  className="text-brand-800 border-surface-300 hover:bg-surface-100 mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed px-4 py-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus size={15} aria-hidden="true" /> Add another property (
                  {properties.length}/5)
                </button>

                <div className="border-surface-200 mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                  <Link href="/pricing" className={secondaryButton}>
                    <ArrowLeft size={16} aria-hidden="true" /> Back to pricing
                  </Link>
                  <button
                    type="button"
                    onClick={continueFromPlans}
                    disabled={quoteLoading || !quote || Boolean(quoteError)}
                    className={primaryButton}
                  >
                    {quoteLoading ? (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    Continue to your details{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </section>
            )}

            {/* Step 2 — owner & property details */}
            {step === 2 && (
              <>
                <section className={cardClass}>
                  <StepHeading
                    step={2}
                    title="Your details"
                    description="This account will own and administer all properties in this order."
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      id="ownerName"
                      label="Full name"
                      required
                      value={owner.name}
                      onChange={(value) => updateOwner("name", value)}
                      error={errors.name}
                      autoComplete="name"
                      placeholder="e.g. Aarav Sharma"
                    />
                    <InputField
                      id="ownerEmail"
                      label="Email address"
                      required
                      type="email"
                      value={owner.email}
                      onChange={(value) => updateOwner("email", value)}
                      error={errors.email}
                      autoComplete="email"
                      placeholder="you@example.com"
                    />
                    <InputField
                      id="ownerUsername"
                      label="Username"
                      required
                      value={owner.username}
                      onChange={(value) =>
                        updateOwner("username", value.toLowerCase())
                      }
                      error={errors.username}
                      autoComplete="username"
                      hint="3–30 characters: letters, numbers, dots, dashes, underscores"
                    />
                    <div>
                      <InputField
                        id="ownerPassword"
                        label="Password"
                        required
                        type={showPassword ? "text" : "password"}
                        value={owner.password}
                        onChange={(value) => updateOwner("password", value)}
                        error={errors.password}
                        autoComplete="new-password"
                        hint="Minimum 12 characters with upper case, lower case and a number"
                        className="[&>input]:pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        aria-controls="ownerPassword"
                        className="text-brand-700/70 hover:bg-surface-100 -mt-9 ml-[calc(100%-2.5rem)] flex h-9 w-9 items-center justify-center rounded-lg"
                      >
                        {showPassword ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                      {owner.password && (
                        <div className="mt-2" aria-live="polite">
                          <div className="flex gap-1" aria-hidden="true">
                            {[1, 2, 3, 4].map((level) => (
                              <span
                                key={level}
                                className={`h-1.5 flex-1 rounded-full ${
                                  passwordStrength(owner.password).score >=
                                  level
                                    ? level <= 2
                                      ? "bg-amber-400"
                                      : "bg-emerald-500"
                                    : "bg-surface-200"
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-brand-700/70 mt-1 text-xs">
                            Strength: {passwordStrength(owner.password).label}
                          </p>
                        </div>
                      )}
                    </div>
                    <InputField
                      id="confirmPassword"
                      label="Confirm password"
                      required
                      type={showPassword ? "text" : "password"}
                      value={owner.confirmPassword}
                      onChange={(value) =>
                        updateOwner("confirmPassword", value)
                      }
                      error={errors.confirmPassword}
                      autoComplete="new-password"
                    />
                  </div>
                </section>

                {properties.map((property, index) => (
                  <section key={property.id} className={cardClass}>
                    <StepHeading
                      step={2}
                      title={`Property ${index + 1} details`}
                      description="Used to create this property in your account after payment."
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <SelectField
                        id={`businessType-${index}`}
                        label="Business type"
                        value={property.businessType}
                        onChange={(value) =>
                          updateProperty(
                            index,
                            "businessType",
                            value as BusinessType,
                          )
                        }
                        options={[
                          { value: "HOTEL", label: "Hotel" },
                          { value: "RESTAURANT", label: "Restaurant" },
                          { value: "BOTH", label: "Hotel + Restaurant" },
                        ]}
                      />
                      <InputField
                        id={`pName-${index}`}
                        label="Property name"
                        required
                        value={property.name}
                        onChange={(value) =>
                          updateProperty(index, "name", value)
                        }
                        error={errors[`p${index}.name`]}
                        placeholder="e.g. The Palm Grove"
                      />
                      <InputField
                        id={`pEmail-${index}`}
                        label="Property email"
                        required
                        type="email"
                        value={property.email}
                        onChange={(value) =>
                          updateProperty(index, "email", value)
                        }
                        error={errors[`p${index}.email`]}
                        placeholder="property@example.com"
                      />
                      <InputField
                        id={`pPhone-${index}`}
                        label="Phone"
                        value={property.phone}
                        onChange={(value) =>
                          updateProperty(index, "phone", value)
                        }
                        error={errors[`p${index}.phone`]}
                        placeholder="+91 98765 43210"
                      />
                      <TextareaField
                        id={`pAddress-${index}`}
                        label="Address"
                        value={property.address}
                        onChange={(value) =>
                          updateProperty(index, "address", value)
                        }
                        placeholder="Street, landmark"
                        maxLength={250}
                      />
                      <InputField
                        id={`pCity-${index}`}
                        label="City"
                        value={property.city}
                        onChange={(value) =>
                          updateProperty(index, "city", value)
                        }
                        maxLength={80}
                      />
                      <InputField
                        id={`pState-${index}`}
                        label="State"
                        value={property.state}
                        onChange={(value) =>
                          updateProperty(index, "state", value)
                        }
                        maxLength={80}
                      />
                      <InputField
                        id={`pPincode-${index}`}
                        label="Pincode"
                        value={property.pincode}
                        onChange={(value) =>
                          updateProperty(index, "pincode", value)
                        }
                        error={errors[`p${index}.pincode`]}
                        maxLength={20}
                      />
                      <InputField
                        id={`pGstin-${index}`}
                        label="GSTIN (optional)"
                        value={property.gstin}
                        onChange={(value) =>
                          updateProperty(index, "gstin", value.toUpperCase())
                        }
                        error={errors[`p${index}.gstin`]}
                        maxLength={20}
                      />
                      <InputField
                        id={`pCheckIn-${index}`}
                        label="Check-in time"
                        type="time"
                        value={property.checkInTime}
                        onChange={(value) =>
                          updateProperty(index, "checkInTime", value)
                        }
                        error={errors[`p${index}.checkInTime`]}
                      />
                      <InputField
                        id={`pCheckOut-${index}`}
                        label="Check-out time"
                        type="time"
                        value={property.checkOutTime}
                        onChange={(value) =>
                          updateProperty(index, "checkOutTime", value)
                        }
                        error={errors[`p${index}.checkOutTime`]}
                      />
                      <InputField
                        id={`pTax-${index}`}
                        label="Property tax %"
                        type="number"
                        min={0}
                        max={100}
                        step={0.01}
                        value={property.taxPercent}
                        onChange={(value) =>
                          updateProperty(index, "taxPercent", Number(value))
                        }
                        error={errors[`p${index}.taxPercent`]}
                        hint="Used for property invoices, not the subscription GST above"
                      />
                    </div>
                  </section>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => goTo(1)}
                    className={secondaryButton}
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Back to plans
                  </button>
                  <button
                    type="button"
                    onClick={continueFromDetails}
                    className={primaryButton}
                  >
                    Review order <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </>
            )}

            {/* Step 3 — review & confirm */}
            {step === 3 && (
              <section className={cardClass}>
                <StepHeading
                  step={3}
                  title="Review & confirm"
                  description="Check everything below before creating your secure payment session."
                />

                <div className="space-y-4">
                  <div className="border-surface-200 bg-surface-50 rounded-xl border p-5">
                    <h3 className="text-brand-900 text-sm font-bold">
                      Account owner
                    </h3>
                    <dl className="text-brand-800 mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-brand-700/60 text-xs">Name</dt>
                        <dd className="font-medium">{owner.name}</dd>
                      </div>
                      <div>
                        <dt className="text-brand-700/60 text-xs">Email</dt>
                        <dd className="font-medium break-all">{owner.email}</dd>
                      </div>
                      <div>
                        <dt className="text-brand-700/60 text-xs">Username</dt>
                        <dd className="font-medium">{owner.username}</dd>
                      </div>
                    </dl>
                  </div>

                  {properties.map((property, index) => {
                    const selection = selections[index];
                    return (
                      <div
                        key={property.id}
                        className="border-surface-200 bg-surface-50 rounded-xl border p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-brand-900 text-sm font-bold">
                            Property {index + 1}: {property.name}
                          </h3>
                          <span className="bg-background-100 text-brand-800 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                            {property.businessType === "BOTH"
                              ? "Hotel + Restaurant"
                              : property.businessType === "HOTEL"
                                ? "Hotel"
                                : "Restaurant"}
                          </span>
                        </div>
                        <p className="text-brand-700/70 mt-1 text-xs">
                          {[
                            property.address,
                            property.city,
                            property.state,
                            property.pincode,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Address not provided"}
                        </p>
                        <p className="text-brand-700/70 mt-1 text-xs">
                          {property.email}
                          {property.phone ? ` · ${property.phone}` : ""}
                          {" · Check-in "}
                          {property.checkInTime}
                          {" / Check-out "}
                          {property.checkOutTime}
                          {" · Tax "}
                          {property.taxPercent}%
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                          {selection.pmsPlanCode && (
                            <span className="text-brand-900 ring-surface-200 rounded-lg bg-white px-2.5 py-1.5 font-semibold ring-1">
                              {planName(selection.pmsPlanCode, plans)}
                            </span>
                          )}
                          {selection.posPlanCode && (
                            <span className="text-brand-900 ring-surface-200 rounded-lg bg-white px-2.5 py-1.5 font-semibold ring-1">
                              {planName(selection.posPlanCode, plans)} ×{" "}
                              {selection.outletCount}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-primary-200 bg-primary-50 text-brand-900 mt-5 rounded-xl border p-4 text-sm">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck
                      size={18}
                      className="text-primary-700 mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="space-y-1.5">
                      <p className="font-semibold">No auto-renew. Ever.</p>
                      <p className="text-brand-800 text-xs leading-relaxed">
                        This is a prepaid{" "}
                        {cycle === "ANNUAL" ? "annual" : "monthly"}{" "}
                        subscription. We will never charge your card
                        automatically — you renew manually from your account
                        when the term ends.
                      </p>
                      <p className="text-brand-800 text-xs leading-relaxed">
                        Each plan has its own post-expiry grace period (as shown
                        on your invoice and in your plan details), during which
                        your account stays accessible so you can renew without
                        losing data. After the grace window ends, access pauses
                        until renewal.
                      </p>
                    </div>
                  </div>
                </div>

                <label className="border-surface-200 mt-5 flex items-start gap-3 rounded-xl border p-4 text-sm">
                  <input
                    type="checkbox"
                    checked={terms}
                    onChange={(event) => {
                      setTerms(event.target.checked);
                      setFormError(null);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#1e3a5f]"
                    aria-describedby={formError ? undefined : "terms-note"}
                  />
                  <span className="text-brand-800">
                    I have read and accept the Terms of Service and understand
                    that this purchase does not auto-renew.
                  </span>
                </label>
                <p
                  id="terms-note"
                  className="text-brand-700/60 mt-1 pl-7 text-xs"
                >
                  By continuing you agree to the subscription terms and Cashfree
                  payment processing.
                </p>

                <div className="border-surface-200 mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                  <button
                    type="button"
                    onClick={() => goTo(2)}
                    className={secondaryButton}
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Back to details
                  </button>
                  <button
                    type="button"
                    onClick={startCheckout}
                    disabled={
                      busy || !quote || quoteLoading || Boolean(quoteError)
                    }
                    className={primaryButton}
                  >
                    {busy ? (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <CreditCard size={16} aria-hidden="true" />
                    )}
                    Continue to payment
                  </button>
                </div>
              </section>
            )}

            {/* Step 4 — payment */}
            {step === 4 && (
              <section className={cardClass}>
                <StepHeading
                  step={4}
                  title="Complete your payment"
                  description="A secure Cashfree checkout opens in a modal. Keep this window open until payment finishes."
                />

                {paymentError && (
                  <div className="mb-5">
                    <Banner>{paymentError}</Banner>
                  </div>
                )}

                {checkout ? (
                  <div className="border-surface-200 bg-surface-50 rounded-xl border p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-brand-700/70 text-xs">
                          Amount payable
                        </p>
                        <p className="text-brand-900 mt-1 text-3xl font-extrabold">
                          {quote
                            ? money(quote.totalAmount)
                            : money(checkout.summary?.totalAmount ?? 0)}
                        </p>
                      </div>
                      <span className="text-brand-800 ring-surface-200 rounded-full bg-white px-3 py-1 text-[11px] font-semibold ring-1">
                        {checkout.environment === "production"
                          ? "Live payments"
                          : "Sandbox payments"}
                      </span>
                    </div>
                    <dl className="text-brand-800 border-surface-200 mt-5 grid gap-3 border-t pt-4 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-brand-700/60">Order ID</dt>
                        <dd className="mt-0.5 font-mono break-all">
                          {checkout.orderId}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-brand-700/60">
                          Session valid until
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {new Date(checkout.expiresAt).toLocaleString("en-IN")}
                        </dd>
                      </div>
                    </dl>
                    <button
                      type="button"
                      onClick={pay}
                      disabled={busy}
                      className={`${primaryButton} mt-6 w-full`}
                    >
                      {busy ? (
                        <LoaderCircle
                          size={17}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <LockKeyhole size={17} aria-hidden="true" />
                      )}
                      {busy
                        ? "Opening secure checkout…"
                        : "Pay securely with Cashfree"}
                    </button>
                    <p className="text-brand-700/60 mt-3 flex items-center justify-center gap-1.5 text-xs">
                      <CircleCheck size={14} aria-hidden="true" />
                      UPI, cards, net banking and wallets supported
                    </p>
                  </div>
                ) : (
                  <Banner tone="error">
                    The payment session could not be created. Go back and try
                    again.
                  </Banner>
                )}

                <div className="border-surface-200 mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                  <button
                    type="button"
                    onClick={() => goTo(3)}
                    className={secondaryButton}
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Back to review
                  </button>
                  <Link
                    href="/pricing"
                    className="text-brand-800 text-xs font-semibold underline underline-offset-4"
                  >
                    Back to pricing
                  </Link>
                </div>
              </section>
            )}
          </div>

          {summary}
        </div>
      </div>
    </div>
  );
}
