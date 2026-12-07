import type { Metadata } from "next";
import CtaBanner from "@/components/marketing/CtaBanner";
import { ROUTES, purposeUrl } from "@/data/siteContent";
import useSiteImages from "@/hooks/useSiteImages";
import ComparisonTable from "./_components/ComparisonTable";
import CustomPricingSection from "./_components/CustomPricingSection";
import FaqAccordion from "./_components/FaqAccordion";
import PricingCatalogClient from "./_components/PricingCatalogClient";
import PricingHero from "./_components/PricingHero";
import {
  COMMERCIAL_RULES,
  COMPARISON_COLUMNS,
  COMPARISON_ROWS,
  CUSTOM_POINTS,
  DEFAULT_IMAGES,
  FAQ_ITEMS,
  HERO_BADGES,
} from "./_data/pricingData";

export const metadata: Metadata = {
  title: "Pricing Plans - HotelOS & Nexus Solutions",
  description:
    "HotelOS fixed-price software subscriptions (Starter, Growth, Enterprise, POS) without devices, and Nexus custom solutions with hardware devices included.",
  alternates: { canonical: ROUTES.pricing },
};

export default function PricingPage() {
  const images = useSiteImages("pricing", DEFAULT_IMAGES);

  return (
    <>
      <PricingHero
        tag="Pricing"
        title={[
          { text: "HotelOS Software." },
          { text: "Nexus With Devices.", accent: true },
        ]}
        description="HotelOS offers fixed-price software subscriptions without physical devices. Nexus offers custom-priced packages with hardware devices included."
        badges={HERO_BADGES}
        image={{
          src: images.hero,
          label: "Dashboard and POS on laptop, tablet and phone",
        }}
      />

      <PricingCatalogClient />

      <CustomPricingSection
        chip="With Devices • Custom Quote"
        title="Nexus PMS & Nexus POS"
        subtitle="Complete hardware-and-software solutions tailored to your property."
        description="Unlike standard HotelOS subscriptions, Nexus packages include physical devices (workstations, POS terminals, printers, KDS, housekeeping tablets, network equipment) along with custom integrations and dedicated onboarding."
        points={CUSTOM_POINTS}
        cta={{ label: "Request Custom Quote", to: purposeUrl("NEXUS_QUOTE") }}
        cards={[
          {
            icon: "bed",
            title: "Nexus PMS",
            tag: "Custom Quote • With Devices",
            description:
              "Front Desk Workstation, Monitor, Printers, Housekeeping Tablets & Network Equipment.",
            image: { src: images.nexusPms, label: "Nexus PMS" },
            cta: { label: "Get Custom Quote", to: purposeUrl("NEXUS_QUOTE") },
          },
          {
            icon: "utensils",
            title: "Nexus POS",
            tag: "Custom Quote • With Devices",
            description:
              "POS Terminal / Touchscreen, Receipt Printer, Kitchen Printer or KDS, Cash Drawer & Network Equipment.",
            image: { src: images.nexusPos, label: "Nexus POS" },
            cta: { label: "Get Custom Quote", to: purposeUrl("NEXUS_QUOTE") },
          },
        ]}
      />

      <ComparisonTable
        title="Quick Comparison"
        subtitle="HotelOS (Software Without Devices) vs. Nexus (Custom Software + Devices)."
        columns={COMPARISON_COLUMNS}
        rows={COMPARISON_ROWS}
      />

      <section className="mx-auto max-w-[1400px] px-6 py-8 lg:px-10">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h3 className="text-base font-bold text-slate-900">
            Important Commercial Rules
          </h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
            {COMMERCIAL_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
      </section>

      <FaqAccordion title="Frequently Asked Questions" items={FAQ_ITEMS} />

      <CtaBanner
        title="Ready to launch with HotelOS or Nexus?"
        description="Subscribe directly via Cashfree or request a custom Nexus hardware + software quotation."
        primaryCta={{ label: "Buy Now", to: ROUTES.checkout }}
        secondaryCta={{
          label: "Request a Quote",
          to: purposeUrl("NEXUS_QUOTE"),
        }}
      />
    </>
  );
}
