"use client";

import { use } from "react";
import CheckoutStatusView from "./CheckoutStatusView";

// Dynamic-segment params are a promise in this Next.js version. Unwrap them
// inside a Suspense boundary so the page keeps a prerendered static shell.
export default function CheckoutStatusRouteClient({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  return <CheckoutStatusView token={token} poll heading="Payment status" />;
}
