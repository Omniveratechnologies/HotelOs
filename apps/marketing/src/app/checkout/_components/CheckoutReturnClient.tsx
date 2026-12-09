"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CheckoutStatusView from "./CheckoutStatusView";

// Rendered inside a Suspense boundary so URL data never blocks prerendering.
export default function CheckoutReturnClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const orderId = searchParams.get("order_id") || "";

  if (!token) {
    return (
      <div className="bg-background-50 flex min-h-screen items-center justify-center px-5 py-14">
        <div className="border-surface-200 w-full max-w-lg rounded-2xl border bg-white p-8 text-center shadow-xs">
          <h1 className="text-brand-900 text-2xl font-bold">
            Missing checkout token
          </h1>
          <p className="text-brand-700/70 mt-2 text-sm">
            This return link is incomplete. Please use the link from your
            checkout or start again.
          </p>
          <Link
            href="/pricing"
            className="bg-brand-900 mt-6 inline-flex rounded-xl px-5 py-3 text-sm font-semibold text-white"
          >
            Back to pricing
          </Link>
        </div>
      </div>
    );
  }

  return (
    <CheckoutStatusView
      token={token}
      orderId={orderId}
      verifyOnMount={Boolean(orderId)}
      poll
      heading="Payment confirmation"
    />
  );
}
