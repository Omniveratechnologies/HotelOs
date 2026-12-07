"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  LockKeyhole,
  Receipt,
  ShieldCheck,
  Sparkles,
  Utensils,
} from "lucide-react";
import { checkoutPlanUrl } from "@/data/siteContent";
import { PMS_TIERS, POS_FEATURES } from "../_data/pricingData";

const POS_PLAN_CODE = "HOTELOS_POS";

/** A zero-price plan is negotiated, not free — never advertise it as ₹0. */
function priceLabel(value: number) {
  return Number(value) <= 0
    ? "Contact sales"
    : `₹${value.toLocaleString("en-IN")}`;
}

export default function PricingCatalogClient() {
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "ANNUAL">(
    "MONTHLY",
  );
  const [selectedPmsCode, setSelectedPmsCode] = useState("HOTELOS_PMS_STARTER");
  const [posOutlets, setPosOutlets] = useState(1);
  const [livePlans, setLivePlans] = useState<
    Record<string, { monthlyPrice: number; annualDiscountPercent: number }>
  >({});
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    // Same-origin proxy: no CORS issues and no backend URL in the browser bundle.
    fetch("/api/public-plans", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.plans?.length) {
          setPlansError(true);
          return;
        }
        const map: Record<
          string,
          { monthlyPrice: number; annualDiscountPercent: number }
        > = {};
        for (const p of data.plans) {
          map[p.code] = {
            monthlyPrice: p.monthlyPrice,
            annualDiscountPercent: p.annualDiscountPercent,
          };
        }
        setLivePlans(map);
        setPlansError(false);
      })
      .catch(() => setPlansError(true))
      .finally(() => setPlansLoading(false));
    return () => controller.abort();
  }, []);

  const posMonthlyPrice = livePlans["HOTELOS_POS"]?.monthlyPrice ?? 2999;

  const selectedPms =
    PMS_TIERS.find((t) => t.code === selectedPmsCode) || PMS_TIERS[0];
  const selectedPmsMonthly =
    livePlans[selectedPms.code]?.monthlyPrice ?? selectedPms.monthlyPrice;
  const starterDiscount =
    livePlans["HOTELOS_PMS_STARTER"]?.annualDiscountPercent ??
    PMS_TIERS[0]?.annualDiscountPercent ??
    20;
  const pmsDiscount =
    livePlans[selectedPms.code]?.annualDiscountPercent ??
    selectedPms.annualDiscountPercent;
  const posDiscount = livePlans["HOTELOS_POS"]?.annualDiscountPercent ?? 0;
  const combinedTotal =
    billingCycle === "ANNUAL"
      ? Number(
          (
            selectedPmsMonthly * 12 * (1 - pmsDiscount / 100) +
            posOutlets * posMonthlyPrice * 12 * (1 - posDiscount / 100)
          ).toFixed(2),
        )
      : Number((selectedPmsMonthly + posOutlets * posMonthlyPrice).toFixed(2));

  return (
    <section className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-widest text-sky-700 uppercase">
            HotelOS — Software Subscriptions (Without Devices)
          </span>
          <h2 className="mt-1 text-3xl font-bold text-slate-900">
            HotelOS PMS &amp; POS Plans
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Use your own compatible computers, tablets and equipment. Powered by
            Cashfree PG.
          </p>
          {plansLoading && (
            <p className="mt-1 text-xs text-slate-500">Loading live prices…</p>
          )}
          {plansError && (
            <p className="mt-1 text-xs text-amber-700">
              Showing standard rates; live prices are temporarily unavailable.
            </p>
          )}
        </div>

        {/* Monthly / Annual Toggle */}
        <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setBillingCycle("MONTHLY")}
            className={`focus-visible:ring-primary-500 rounded-full px-4 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none ${
              billingCycle === "MONTHLY"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("ANNUAL")}
            className={`focus-visible:ring-primary-500 rounded-full px-4 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none ${
              billingCycle === "ANNUAL"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600"
            }`}
          >
            Yearly (Save {starterDiscount}%)
          </button>
        </div>
      </div>

      {/* 3 PMS Tiers */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {PMS_TIERS.map((tier) => {
          const monthly =
            livePlans[tier.code]?.monthlyPrice ?? tier.monthlyPrice;
          const discount =
            livePlans[tier.code]?.annualDiscountPercent ??
            tier.annualDiscountPercent;
          const annualTotal = Number(
            (monthly * 12 * (1 - discount / 100)).toFixed(2),
          );
          const displayPrice =
            billingCycle === "ANNUAL"
              ? annualTotal.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })
              : monthly.toLocaleString("en-IN");

          return (
            <div
              key={tier.code}
              className={`flex flex-col justify-between rounded-2xl border p-6 shadow-xs ${
                tier.badge === "Most Popular"
                  ? "border-sky-600 bg-sky-50/30 ring-1 ring-sky-600"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase">
                    {tier.roomLimit} • {tier.devices}
                  </span>
                  {tier.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <Sparkles size={11} /> {tier.badge}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-xl font-bold text-slate-900">
                  {tier.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {tier.suitableFor}
                </p>

                <div className="mt-4">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {Number(monthly) <= 0
                      ? "Contact sales"
                      : `₹${displayPrice}`}
                  </span>
                  <span className="text-sm text-slate-500">
                    {billingCycle === "ANNUAL" ? " / year" : " / month"}
                  </span>
                  {billingCycle === "ANNUAL" && Number(monthly) > 0 && (
                    <div className="mt-1 text-xs font-semibold text-emerald-700">
                      {discount}% annual savings applied (₹
                      {monthly.toLocaleString("en-IN")}/mo regular)
                    </div>
                  )}
                </div>

                <ul className="mt-5 space-y-2 border-t pt-4 text-sm text-slate-700">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        size={16}
                        className="mt-0.5 shrink-0 text-emerald-600"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                <Link
                  href={`/checkout?plan=${tier.code}&cycle=${billingCycle}`}
                  className="focus-visible:ring-primary-500 block w-full rounded-xl bg-slate-900 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  Get Started
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact reassurance next to the plan CTAs. */}
      <ul className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <li className="flex items-center gap-2">
          <LockKeyhole size={14} className="text-emerald-700" /> Cashfree secure
          payment
        </li>
        <li className="flex items-center gap-2">
          <Receipt size={14} className="text-emerald-700" /> GST invoice
        </li>
        <li className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-emerald-700" /> No auto-renew
        </li>
        <li className="flex items-center gap-2">
          <Check size={14} className="text-emerald-700" /> Per-plan grace period
        </li>
      </ul>

      {/* HotelOS POS + Combined Calculator */}
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-amber-300 bg-amber-50/40 p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 uppercase">
              <Utensils size={14} /> HotelOS POS — Restaurant Plan
            </span>
            <span className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              Without Devices
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {priceLabel(posMonthlyPrice)}{" "}
            {Number(posMonthlyPrice) > 0 && (
              <span className="text-sm font-normal text-slate-600">
                / outlet / month
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Complete software-based POS for restaurants, cafés and food-service
            businesses.
          </p>
          <ul className="mt-4 grid gap-2 text-xs text-slate-700 sm:grid-cols-2">
            {POS_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-1.5">
                <Check size={14} className="mt-0.5 shrink-0 text-amber-700" />
                <span>{f}</span>
              </li>
            ))}
          </ul>

          <Link
            href={checkoutPlanUrl(POS_PLAN_CODE, billingCycle)}
            className="focus-visible:ring-primary-500 mt-5 block w-full rounded-xl bg-slate-900 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Get Started
          </Link>
        </div>

        {/* Hotel + Restaurant Combined Estimator */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase">
              Combined Package Estimator
            </span>
            <h3 className="mt-1 text-xl font-bold text-slate-900">
              HotelOS PMS + HotelOS POS
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Operating both a hotel and restaurant? Estimate your monthly
              software total.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Select PMS Plan
                </label>
                <select
                  value={selectedPmsCode}
                  onChange={(e) => setSelectedPmsCode(e.target.value)}
                  className="focus-visible:ring-primary-500 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  {PMS_TIERS.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.name} (₹
                      {(
                        livePlans[t.code]?.monthlyPrice ?? t.monthlyPrice
                      ).toLocaleString("en-IN")}
                      )
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  POS Outlets
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={posOutlets}
                  onChange={(e) =>
                    setPosOutlets(
                      Math.max(1, Math.min(50, Number(e.target.value) || 1)),
                    )
                  }
                  className="focus-visible:ring-primary-500 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-4">
            <div>
              <div className="text-xs text-slate-500">
                Estimated {billingCycle === "ANNUAL" ? "Annual" : "Monthly"}{" "}
                Total
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                ₹
                {combinedTotal.toLocaleString("en-IN", {
                  minimumFractionDigits: billingCycle === "ANNUAL" ? 2 : 0,
                })}
                <span className="text-xs font-normal text-slate-500">
                  {" "}
                  / {billingCycle === "ANNUAL" ? "year" : "month"} (excl. taxes)
                </span>
              </div>
            </div>
            <Link
              href={`/checkout?plan=${selectedPms.code},${POS_PLAN_CODE}&cycle=${billingCycle}`}
              className="focus-visible:ring-primary-500 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Get Combined Plan
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
