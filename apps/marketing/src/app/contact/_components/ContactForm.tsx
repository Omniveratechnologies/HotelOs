"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { ROUTES, checkoutPlanUrl, type LeadPurpose } from "@/data/siteContent";

type BusinessType = "HOTEL" | "RESTAURANT" | "BOTH" | "OTHER";
type PreferredContact = "EMAIL" | "PHONE" | "WHATSAPP";
type TimeSlot = "MORNING" | "AFTERNOON" | "EVENING";

interface FormState {
  purpose: LeadPurpose;
  planCode: string;
  businessType: BusinessType;
  rooms: number;
  outlets: number;
  devices: number;
  name: string;
  email: string;
  phone: string;
  preferredContact: PreferredContact;
  preferredTimeSlot: TimeSlot;
  message: string;
  consent: boolean;
}

type Errors = Partial<Record<keyof FormState, string>>;

// Local catalog keeps labels human-readable without a second network request.
// The live plan catalog on /pricing remains the source of truth for prices.
const PLAN_OPTIONS = [
  { code: "HOTELOS_PMS_STARTER", label: "HotelOS PMS — Starter" },
  { code: "HOTELOS_PMS_GROWTH", label: "HotelOS PMS — Growth" },
  { code: "HOTELOS_PMS_ENTERPRISE", label: "HotelOS PMS — Enterprise" },
  { code: "HOTELOS_POS", label: "HotelOS POS — Restaurant" },
  { code: "NEXUS_PMS", label: "Nexus PMS (custom quote, with devices)" },
  { code: "NEXUS_POS", label: "Nexus POS (custom quote, with devices)" },
] as const;

const PURPOSE_CARDS: Array<{
  purpose: LeadPurpose;
  title: string;
  description: string;
  badge?: string;
}> = [
  {
    purpose: "BUY_HOTELOS",
    title: "Buy HOTELOS",
    description:
      "Fixed-price PMS & POS subscriptions. Self-serve checkout is available now.",
    badge: "Fastest",
  },
  {
    purpose: "NEXUS_QUOTE",
    title: "Nexus quote",
    description:
      "Custom software + hardware package with devices, integrations and onboarding.",
  },
  {
    purpose: "DEMO",
    title: "Book a demo",
    description: "See the platform in action with a guided walkthrough.",
  },
  {
    purpose: "SUPPORT",
    title: "Get support",
    description: "Need help with an existing account or a technical issue?",
  },
];

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s()-]{5,19}$/;

function parsePurpose(raw: string | null): LeadPurpose {
  if (
    raw === "NEXUS_QUOTE" ||
    raw === "DEMO" ||
    raw === "SUPPORT" ||
    raw === "NEWSLETTER"
  ) {
    return raw;
  }
  return "BUY_HOTELOS";
}

function initialState(purpose: LeadPurpose, rawPlan: string | null): FormState {
  const isNexus = purpose === "NEXUS_QUOTE" || rawPlan?.startsWith("NEXUS");
  const planCode = PLAN_OPTIONS.some((p) => p.code === rawPlan)
    ? (rawPlan as string)
    : isNexus
      ? "NEXUS_PMS"
      : "HOTELOS_PMS_STARTER";
  return {
    purpose,
    planCode,
    businessType: "HOTEL",
    rooms: 1,
    outlets: purpose === "BUY_HOTELOS" && planCode === "HOTELOS_POS" ? 1 : 0,
    devices: 0,
    name: "",
    email: "",
    phone: "",
    preferredContact: "EMAIL",
    preferredTimeSlot: "MORNING",
    message: "",
    consent: false,
  };
}

function validate(form: FormState): Errors {
  const errors: Errors = {};
  // Mirror the backend lead schema so the form never submits a 400.
  if (form.name.trim().length < 2 || form.name.trim().length > 100) {
    errors.name = "Enter your name (2–100 characters).";
  }
  if (!EMAIL_RE.test(form.email.trim()) || form.email.trim().length > 150) {
    errors.email = "Enter a valid email address (up to 150 characters).";
  }
  if (form.preferredContact !== "EMAIL" && !PHONE_RE.test(form.phone.trim())) {
    errors.phone =
      "Enter a phone number so we can reach you on your preferred channel.";
  } else if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) {
    errors.phone = "Enter a valid phone number.";
  }
  if (!PLAN_OPTIONS.some((p) => p.code === form.planCode)) {
    errors.planCode = "Choose a plan from the list.";
  }
  if (!Number.isInteger(form.rooms) || form.rooms < 0 || form.rooms > 10000) {
    errors.rooms = "Rooms must be a whole number between 0 and 10,000.";
  }
  if (
    !Number.isInteger(form.outlets) ||
    form.outlets < 0 ||
    form.outlets > 1000
  ) {
    errors.outlets = "Outlets must be a whole number between 0 and 1,000.";
  }
  if (
    !Number.isInteger(form.devices) ||
    form.devices < 0 ||
    form.devices > 1000
  ) {
    errors.devices = "Devices must be a whole number between 0 and 1,000.";
  }
  if (form.message.trim().length > 1000) {
    errors.message = "Keep your message under 1,000 characters.";
  }
  if (!form.consent)
    errors.consent = "Please consent to being contacted about this request.";
  return errors;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs font-medium text-rose-600">
      {message}
    </p>
  );
}

export default function ContactForm() {
  // Read URL data directly on first render — no effect-driven default flash.
  const searchParams = useSearchParams();
  const purpose = parsePurpose(searchParams.get("purpose"));
  const [form, setForm] = useState<FormState>(() =>
    initialState(purpose, searchParams.get("plan")),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [submitError, setSubmitError] = useState("");

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const choosePurpose = (next: LeadPurpose) => {
    setForm((current) => ({
      ...current,
      purpose: next,
      ...(next === "NEXUS_QUOTE"
        ? {
            planCode: current.planCode.startsWith("NEXUS")
              ? current.planCode
              : "NEXUS_PMS",
          }
        : current.planCode.startsWith("NEXUS")
          ? { planCode: "HOTELOS_PMS_STARTER" }
          : {}),
    }));
    setErrors({});
    setSubmitError("");
    setStatus("idle");
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus("error");
      setSubmitError("Please correct the highlighted fields and try again.");
      return;
    }
    setStatus("sending");
    setSubmitError("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          businessType: form.businessType,
          planCode: form.planCode,
          message: form.message.trim(),
          source: "contact",
          purpose: form.purpose,
          rooms: form.rooms,
          outlets: form.outlets,
          devices: form.devices,
          preferredContact: form.preferredContact,
          preferredTimeSlot: form.preferredTimeSlot,
          consent: form.consent,
        }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.success === false) {
        throw new Error(
          data?.message || "Could not send your request. Please try again.",
        );
      }
      setStatus("sent");
    } catch (error) {
      setStatus("error");
      setSubmitError(
        error instanceof Error ? error.message : "Could not send your request.",
      );
    }
  };

  if (status === "sent") {
    return (
      <section className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
        <CheckCircle2 className="h-8 w-8 text-emerald-700" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold text-emerald-900">
          Thanks — we have your request.
        </h2>
        <p className="mt-2 text-sm text-emerald-800">
          Our team will contact you at {form.email} shortly. Here is what
          happens next:
        </p>
        <ol className="mt-4 list-inside list-decimal space-y-2 text-sm text-emerald-900">
          <li>
            We review your property size, plan and preferred contact time.
          </li>
          <li>
            {form.purpose === "NEXUS_QUOTE"
              ? "A solutions specialist prepares a custom hardware + software quote."
              : "A specialist confirms setup options and answers any questions."}
          </li>
          <li>You will hear from us within one business day.</li>
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={ROUTES.pricing} className={buttonClass}>
            See Plans <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link
            href={ROUTES.home}
            className="focus-visible:ring-primary-500 inline-flex items-center rounded-xl border border-emerald-300 px-6 py-3 text-sm font-semibold text-emerald-900 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Back to home
          </Link>
        </div>
      </section>
    );
  }

  const checkoutPlan = form.planCode.startsWith("HOTELOS")
    ? form.planCode
    : "HOTELOS_PMS_STARTER";

  return (
    <>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {PURPOSE_CARDS.map((card) => {
          const active = card.purpose === form.purpose;
          return (
            <button
              key={card.purpose}
              type="button"
              aria-pressed={active}
              onClick={() => choosePurpose(card.purpose)}
              className={`focus-visible:ring-primary-500 rounded-2xl border p-5 text-left transition focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none ${
                active
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-400"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-sm font-bold ${active ? "text-white" : "text-slate-900"}`}
                >
                  {card.title}
                </span>
                {card.badge && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 uppercase">
                    {card.badge}
                  </span>
                )}
              </div>
              <p
                className={`mt-2 text-xs leading-relaxed ${active ? "text-white/75" : "text-slate-600"}`}
              >
                {card.description}
              </p>
            </button>
          );
        })}
      </div>

      {form.purpose === "BUY_HOTELOS" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div>
            <p className="text-sm font-bold text-emerald-900">
              Already picked a plan?
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Checkout takes a few minutes — no sales call required.
            </p>
          </div>
          <Link href={checkoutPlanUrl(checkoutPlan)} className={buttonClass}>
            Continue to secure checkout{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      <form
        onSubmit={submit}
        noValidate
        className="mt-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        {status === "error" && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <p className="font-semibold">
              {submitError || "Something went wrong."}
            </p>
            <button
              type="button"
              onClick={() => void submit()}
              className="focus-visible:ring-primary-500 mt-2 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Retry submission
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-700">
            Your name *
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              className={inputClass}
              placeholder="e.g. Aarav Sharma"
              autoComplete="name"
              maxLength={100}
            />
            <FieldError id="contact-name-error" message={errors.name} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Email *
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? "contact-email-error" : undefined
              }
              className={inputClass}
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={150}
            />
            <FieldError id="contact-email-error" message={errors.email} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Phone
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={
                errors.phone ? "contact-phone-error" : undefined
              }
              className={inputClass}
              placeholder="+91 98765 43210"
              autoComplete="tel"
              maxLength={20}
            />
            <FieldError id="contact-phone-error" message={errors.phone} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Interested plan
            <select
              value={form.planCode}
              onChange={(e) => set("planCode", e.target.value)}
              aria-invalid={Boolean(errors.planCode)}
              aria-describedby={
                errors.planCode ? "contact-plan-error" : undefined
              }
              className={inputClass}
            >
              {PLAN_OPTIONS.map((plan) => (
                <option key={plan.code} value={plan.code}>
                  {plan.label}
                </option>
              ))}
            </select>
            <FieldError id="contact-plan-error" message={errors.planCode} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-700">
            Business type
            <select
              value={form.businessType}
              onChange={(e) =>
                set("businessType", e.target.value as BusinessType)
              }
              className={inputClass}
            >
              <option value="HOTEL">Hotel</option>
              <option value="RESTAURANT">Restaurant</option>
              <option value="BOTH">Hotel + Restaurant</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Preferred contact method
            <select
              value={form.preferredContact}
              onChange={(e) =>
                set("preferredContact", e.target.value as PreferredContact)
              }
              className={inputClass}
            >
              <option value="EMAIL">Email</option>
              <option value="PHONE">Phone call</option>
              <option value="WHATSAPP">WhatsApp</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Rooms
            <input
              type="number"
              min={0}
              max={10000}
              value={form.rooms}
              onChange={(e) =>
                set("rooms", Math.max(0, Number(e.target.value) || 0))
              }
              aria-invalid={Boolean(errors.rooms)}
              aria-describedby={
                errors.rooms ? "contact-rooms-error" : undefined
              }
              className={inputClass}
            />
            <FieldError id="contact-rooms-error" message={errors.rooms} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Outlets
            <input
              type="number"
              min={0}
              max={1000}
              value={form.outlets}
              onChange={(e) =>
                set("outlets", Math.max(0, Number(e.target.value) || 0))
              }
              aria-invalid={Boolean(errors.outlets)}
              aria-describedby={
                errors.outlets ? "contact-outlets-error" : undefined
              }
              className={inputClass}
            />
            <FieldError id="contact-outlets-error" message={errors.outlets} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Devices
            <input
              type="number"
              min={0}
              max={1000}
              value={form.devices}
              onChange={(e) =>
                set("devices", Math.max(0, Number(e.target.value) || 0))
              }
              aria-invalid={Boolean(errors.devices)}
              aria-describedby={
                errors.devices ? "contact-devices-error" : undefined
              }
              className={inputClass}
            />
            <FieldError id="contact-devices-error" message={errors.devices} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Preferred time slot
            <select
              value={form.preferredTimeSlot}
              onChange={(e) =>
                set("preferredTimeSlot", e.target.value as TimeSlot)
              }
              className={inputClass}
            >
              <option value="MORNING">Morning (9 AM – 12 PM)</option>
              <option value="AFTERNOON">Afternoon (12 PM – 5 PM)</option>
              <option value="EVENING">Evening (5 PM – 8 PM)</option>
            </select>
          </label>
        </div>

        <label className="block text-xs font-semibold text-slate-700">
          Message
          <textarea
            rows={4}
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            maxLength={1000}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "contact-message-error" : undefined
            }
            className={inputClass}
            placeholder="Tell us about your property, integrations and timeline"
          />
          <FieldError id="contact-message-error" message={errors.message} />
        </label>

        <label className="flex items-start gap-3 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={form.consent}
            onChange={(e) => set("consent", e.target.checked)}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={
              errors.consent ? "contact-consent-error" : undefined
            }
            className="focus-visible:ring-primary-500 mt-0.5 h-4 w-4 shrink-0 accent-[#1e3a5f] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          />
          <span>
            I consent to HotelOS contacting me about this request via my
            preferred channel. *
          </span>
        </label>
        <FieldError id="contact-consent-error" message={errors.consent} />

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={15} aria-hidden="true" /> Your details are used
            only to respond to this enquiry.
          </p>
          <button
            type="submit"
            disabled={status === "sending"}
            className={buttonClass}
          >
            {status === "sending" ? "Sending…" : "Send request"}
            {status !== "sending" && (
              <ArrowRight size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </form>
    </>
  );
}
