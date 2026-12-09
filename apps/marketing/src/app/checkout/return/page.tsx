import { Suspense } from "react";
import type { Metadata } from "next";
import CheckoutLoading from "../_components/CheckoutLoading";
import CheckoutReturnClient from "../_components/CheckoutReturnClient";

export const metadata: Metadata = {
  title: "Payment confirmation — HotelOS",
  description: "Confirmation status for your HotelOS subscription payment.",
};

export default function CheckoutReturnPage() {
  return (
    <Suspense fallback={<CheckoutLoading label="Checking your payment…" />}>
      <CheckoutReturnClient />
    </Suspense>
  );
}
