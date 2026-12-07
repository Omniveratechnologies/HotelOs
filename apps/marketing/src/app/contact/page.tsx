import { Suspense } from "react";
import type { Metadata } from "next";
import ContactForm from "./_components/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us — HOTELOS, Nexus Quote, Demo & Support",
  description:
    "Buy HotelOS plans, request a Nexus hardware quote, book a demo or get support. Tell us how to reach you and when.",
  alternates: { canonical: "/contact" },
};

function ContactFormFallback() {
  return (
    <div
      aria-hidden="true"
      className="mt-8 h-96 animate-pulse rounded-2xl border border-slate-200 bg-white"
    />
  );
}

// The form reads the purpose/plan query params; the Suspense boundary lets the
// rest of the page prerender and avoids a default-purpose flash on hydration.
export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <span className="text-xs font-bold tracking-widest text-sky-700 uppercase">
        Talk to our team
      </span>
      <h1 className="mt-2 text-4xl font-bold text-slate-900">
        Get started with HotelOS or Nexus
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
        Choose what you need below. You can buy a fixed-price HotelOS plan
        immediately, request a custom Nexus quote with devices, book a demo or
        reach support.
      </p>

      <Suspense fallback={<ContactFormFallback />}>
        <ContactForm />
      </Suspense>
    </div>
  );
}
