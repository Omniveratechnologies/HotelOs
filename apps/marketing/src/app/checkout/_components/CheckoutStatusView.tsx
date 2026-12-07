"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CircleCheck,
  CircleX,
  Clock,
  CreditCard,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { money, readJson, type CheckoutStatus } from "../_lib/checkout";
import {
  isPaymentCancelled,
  openCashfreeCheckout,
  paymentErrorText,
  type CashfreeCheckoutResult,
} from "../_lib/cashfree";
import { Banner } from "./FormControls";

const POLL_INTERVAL_MS = 5_000;
const MAX_POLL_MS = 5 * 60 * 1_000;
const SUB_ADMIN_URL =
  process.env.NEXT_PUBLIC_SUB_ADMIN_URL || "http://localhost:5174";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-brand-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-surface-300 bg-white px-5 py-3 text-sm font-semibold text-brand-800 transition hover:bg-surface-100 disabled:cursor-not-allowed disabled:opacity-50";

interface RetryResponse {
  token: string;
  orderId: string;
  paymentSessionId: string;
  environment: string;
  expiresAt: string;
}

export default function CheckoutStatusView({
  token,
  orderId,
  verifyOnMount = false,
  poll = false,
  heading = "Payment status",
}: {
  token: string;
  orderId?: string;
  verifyOnMount?: boolean;
  poll?: boolean;
  heading?: string;
}) {
  const endpoint = `/api/onboarding/checkout/${encodeURIComponent(token)}`;
  const [status, setStatus] = useState<CheckoutStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [polling, setPolling] = useState(poll);

  const fetchStatus = useCallback(
    async (showLoader = false) => {
      if (showLoader) setLoading(true);
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = await readJson<CheckoutStatus>(response);
        setStatus(data);
        setLoadError(null);
      } catch (error) {
        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load checkout status.",
        );
      } finally {
        setLoading(false);
      }
    },
    [endpoint],
  );

  const verify = useCallback(
    async (cfOrderId: string): Promise<CheckoutStatus> => {
      const response = await fetch(`${endpoint}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cfOrderId }),
        cache: "no-store",
      });
      return readJson<CheckoutStatus>(response);
    },
    [endpoint],
  );

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        if (verifyOnMount && orderId) {
          const data = await verify(orderId);
          if (active) setStatus(data);
        } else {
          await fetchStatus();
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to verify this payment.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [orderId, verifyOnMount, verify, fetchStatus]);

  useEffect(() => {
    if (!poll || !polling || status?.status !== "PENDING" || pollTimedOut)
      return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - started >= MAX_POLL_MS) {
        window.clearInterval(timer);
        setPolling(false);
        setPollTimedOut(true);
        return;
      }
      void fetchStatus();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [poll, polling, status?.status, pollTimedOut, fetchStatus]);

  const checkAgain = async () => {
    if (!status?.orderId) return;
    setBusy(true);
    setActionError(null);
    try {
      const data = await verify(status.orderId);
      setStatus(data);
      setLoadError(null);
    } catch (error) {
      setActionError(paymentErrorText(error));
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const response = await fetch(`${endpoint}/retry`, {
        method: "POST",
        cache: "no-store",
      });
      const session = await readJson<RetryResponse>(response);
      let result: CashfreeCheckoutResult | undefined;
      try {
        result = await openCashfreeCheckout(
          session.paymentSessionId,
          session.environment,
        );
        if (result?.error) {
          setActionError(
            isPaymentCancelled(result.error)
              ? "Payment was cancelled. You can try again whenever you're ready."
              : paymentErrorText(result.error),
          );
        }
      } catch (error) {
        if (isPaymentCancelled(error)) {
          setActionError(
            "Payment was cancelled. You can try again whenever you're ready.",
          );
        } else {
          throw error;
        }
      }
      try {
        await verify(result?.orderId || session.orderId);
      } catch {
        // Status polling will confirm the result if verification is delayed.
      }
      setPollTimedOut(false);
      setPolling(poll);
      await fetchStatus();
    } catch (error) {
      setActionError(paymentErrorText(error));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const response = await fetch(`${endpoint}/cancel`, {
        method: "POST",
        cache: "no-store",
      });
      setStatus(await readJson<CheckoutStatus>(response));
      setPolling(false);
    } catch (error) {
      setActionError(paymentErrorText(error));
    } finally {
      setBusy(false);
    }
  };

  const state = status?.status;
  const cancelledByCustomer = status?.reason === "cancelled_by_customer";

  let visual: { icon: ReactNode; tone: string; title: string; message: string };
  if (state === "PAID") {
    visual = {
      icon: <CircleCheck size={34} aria-hidden="true" />,
      tone: "text-emerald-700 bg-emerald-50 border-emerald-200",
      title: "Payment successful — you're all set!",
      message:
        "Your properties are provisioned and your subscription is active. We've emailed your login details.",
    };
  } else if (state === "FAILED") {
    visual = {
      icon: <CircleX size={34} aria-hidden="true" />,
      tone: "text-red-700 bg-red-50 border-red-200",
      title: "Payment failed",
      message:
        "Your payment was not completed. No charge has been applied for this order — you can retry with another method.",
    };
  } else if (state === "CANCELLED") {
    visual = {
      icon: <CircleX size={34} aria-hidden="true" />,
      tone: "text-amber-800 bg-amber-50 border-amber-200",
      title: cancelledByCustomer
        ? "Payment cancelled by you"
        : "Checkout cancelled",
      message:
        "This checkout session was cancelled before payment completed. Your details are saved if you want to try again.",
    };
  } else if (state === "EXPIRED") {
    visual = {
      icon: <Clock size={34} aria-hidden="true" />,
      tone: "text-amber-800 bg-amber-50 border-amber-200",
      title: "Checkout session expired",
      message:
        "This payment session is no longer valid. Start a fresh payment session to continue — your quote is preserved.",
    };
  } else {
    visual = {
      icon: <Clock size={34} aria-hidden="true" />,
      tone: "text-brand-800 bg-primary-50 border-primary-200",
      title: "Confirm your payment",
      message:
        "Approve the request in your UPI or bank app. This page updates automatically once the payment is confirmed.",
    };
  }

  return (
    <div className="bg-background-50 min-h-screen px-5 py-10 sm:px-8 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-primary-700 text-xs font-bold tracking-widest uppercase">
              HotelOS checkout
            </span>
            <h1 className="text-brand-900 mt-2 text-3xl font-extrabold tracking-tight">
              {heading}
            </h1>
          </div>
          <Link
            href="/pricing"
            className="text-brand-800 text-xs font-semibold underline underline-offset-4"
          >
            Back to pricing
          </Link>
        </div>

        {actionError && (
          <div className="mb-5">
            <Banner>{actionError}</Banner>
          </div>
        )}
        {loadError && !status && (
          <div className="mb-5">
            <Banner tone="error">
              {loadError}{" "}
              <button
                type="button"
                onClick={() => void fetchStatus(true)}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </Banner>
          </div>
        )}

        <div className="border-surface-200 rounded-2xl border bg-white p-6 shadow-xs sm:p-8">
          {loading && !status ? (
            <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-center">
              <LoaderCircle
                size={30}
                className="text-brand-800 animate-spin"
                aria-hidden="true"
              />
              <p className="text-brand-800 text-sm font-semibold" role="status">
                Checking your payment status…
              </p>
            </div>
          ) : status ? (
            <>
              <div
                className={`flex flex-col items-center rounded-xl border p-6 text-center ${visual.tone}`}
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/80">
                  {visual.icon}
                </span>
                <h2 className="mt-4 text-xl font-bold sm:text-2xl">
                  {visual.title}
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed">
                  {visual.message}
                </p>
                {state === "PENDING" && (
                  <p
                    className="mt-3 flex items-center gap-2 text-xs font-semibold"
                    role="status"
                  >
                    <LoaderCircle
                      size={14}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    {polling
                      ? "Checking every 5 seconds (up to 5 minutes)…"
                      : pollTimedOut
                        ? "Automatic checks have stopped — use the button below."
                        : "Check again whenever you're ready."}
                  </p>
                )}
              </div>

              <div className="bg-surface-50 mt-6 grid gap-3 rounded-xl p-5 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-brand-700/60 text-xs">Order ID</p>
                  <p className="text-brand-900 mt-1 font-mono text-xs break-all">
                    {status.orderId}
                  </p>
                </div>
                <div>
                  <p className="text-brand-700/60 text-xs">Amount</p>
                  <p className="text-brand-900 mt-1 text-lg font-bold">
                    {money(status.quote?.totalAmount ?? 0)}
                  </p>
                </div>
                <div>
                  <p className="text-brand-700/60 text-xs">Properties</p>
                  <p className="text-brand-900 mt-1 font-medium">
                    {status.properties?.length ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-brand-700/60 text-xs">Payment attempts</p>
                  <p className="text-brand-900 mt-1 font-medium">
                    {status.attempts ?? 1}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {state === "PAID" ? (
                  <>
                    <a
                      href={`${SUB_ADMIN_URL}/login`}
                      className={primaryButton}
                    >
                      <LockKeyhole size={16} aria-hidden="true" /> Go to your
                      dashboard
                    </a>
                    <Link href="/pricing" className={secondaryButton}>
                      <ArrowLeft size={16} aria-hidden="true" /> Back to pricing
                    </Link>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={retry}
                      disabled={busy}
                      className={primaryButton}
                    >
                      {busy ? (
                        <LoaderCircle
                          size={16}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <RefreshCw size={16} aria-hidden="true" />
                      )}
                      {state === "PENDING"
                        ? "Try a new payment"
                        : "Retry payment"}
                    </button>
                    {state === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={checkAgain}
                          disabled={busy || !status.orderId}
                          className={secondaryButton}
                        >
                          <CreditCard size={16} aria-hidden="true" /> I've paid
                          — check again
                        </button>
                        <button
                          type="button"
                          onClick={cancel}
                          disabled={busy}
                          className="rounded-xl px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          Cancel checkout
                        </button>
                      </>
                    )}
                    <Link href="/pricing" className={secondaryButton}>
                      <ArrowLeft size={16} aria-hidden="true" /> Back to pricing
                    </Link>
                  </>
                )}
              </div>

              <p className="text-brand-700/60 border-surface-200 mt-6 flex items-start gap-2 border-t pt-5 text-xs leading-relaxed">
                <ShieldCheck
                  size={15}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Payments are processed by Cashfree. Subscriptions never
                  auto-renew, and each plan includes its own post-expiry grace
                  period so you can renew without losing access to your data.
                </span>
              </p>
            </>
          ) : (
            <Banner tone="error">
              We couldn't load this checkout.{" "}
              <button
                type="button"
                onClick={() => void fetchStatus(true)}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </Banner>
          )}
        </div>
      </div>
    </div>
  );
}
