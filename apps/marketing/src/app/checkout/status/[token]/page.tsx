import { Suspense } from "react";
import type { Metadata } from "next";
import CheckoutLoading from "../../_components/CheckoutLoading";
import CheckoutStatusRouteClient from "../../_components/CheckoutStatusRouteClient";

export const metadata: Metadata = {
  title: "Checkout status — HotelOS",
  description: "Live status of your HotelOS subscription payment.",
};

// Per-token status is inherently request-specific; this route is allowed to
// block at the shared layout (which reads usePathname in SiteHeader).
export const instant = false;

export default function CheckoutStatusPage(
  props: PageProps<"/checkout/status/[token]">,
) {
  return (
    <Suspense
      fallback={<CheckoutLoading label="Checking your payment status…" />}
    >
      <CheckoutStatusRouteClient params={props.params} />
    </Suspense>
  );
}
