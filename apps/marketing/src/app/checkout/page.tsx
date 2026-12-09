import { Suspense } from "react";
import type { Metadata } from "next";
import CheckoutFlow from "./_components/CheckoutFlow";
import CheckoutLoading from "./_components/CheckoutLoading";

export const metadata: Metadata = {
  title: "Checkout — HotelOS Subscriptions",
  description:
    "Choose your HotelOS PMS and POS plans, add your property details and pay securely with Cashfree.",
  alternates: { canonical: "/checkout" },
  robots: { index: false, follow: true },
};

export default function CheckoutPage(props: PageProps<"/checkout">) {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutFlow searchParams={props.searchParams} />
    </Suspense>
  );
}
