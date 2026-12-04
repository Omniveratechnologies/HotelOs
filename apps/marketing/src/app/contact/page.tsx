"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type FormState = {
  name: string;
  email: string;
  phone: string;
  businessType: "HOTEL" | "RESTAURANT" | "BOTH" | "OTHER";
  planCode: string;
  message: string;
};

const EMPTY: FormState = {
  name: "",
  email: "",
  phone: "",
  businessType: "HOTEL",
  planCode: "",
  message: "",
};

export default function ContactPage() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const plan = params.get("plan");
    // oxlint-disable-next-line react/set-state-in-effect -- sync URL query into initial form state once on mount
    if (plan) setForm((f) => ({ ...f, planCode: plan }));
  }, []);

  const set = (key: keyof FormState, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        throw new Error(data?.message || "Could not send your request");
      }
      setStatus("sent");
      setForm(EMPTY);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Could not send request");
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <span className="text-xs font-bold tracking-widest text-sky-700 uppercase">
        Talk to our team
      </span>
      <h1 className="mt-2 text-4xl font-bold text-slate-900">
        Get started with HotelOS or Nexus
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        Tell us about your property and the plan you are interested in. Our team
        will help you onboard and, for Nexus packages, prepare a custom quote
        with the right device configuration.
      </p>

      {status === "sent" ? (
        <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <h2 className="text-lg font-bold text-emerald-900">Thank you!</h2>
          <p className="mt-1 text-sm text-emerald-800">
            We received your request and will get in touch shortly.
          </p>
          <Link
            href="/pricing"
            className="mt-4 inline-block text-sm font-semibold text-sky-700 underline"
          >
            Back to pricing
          </Link>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          {(status === "error" || error) && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {error || "Something went wrong. Please try again."}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Your name
              <input
                required
                minLength={2}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Email
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Phone
              <input
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Business type
              <select
                value={form.businessType}
                onChange={(e) => set("businessType", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="HOTEL">Hotel</option>
                <option value="RESTAURANT">Restaurant</option>
                <option value="BOTH">Hotel + Restaurant</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
          </div>
          <label className="block text-xs font-semibold text-slate-700">
            Interested plan
            <input
              value={form.planCode}
              onChange={(e) => set("planCode", e.target.value)}
              placeholder="e.g. HOTELOS_PMS_GROWTH or NEXUS_POS"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Message
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => set("message", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              placeholder="Rooms, outlets, devices and integrations you need"
            />
          </label>
          <button
            type="submit"
            disabled={status === "sending"}
            className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {status === "sending" ? "Sending…" : "Send request"}
          </button>
        </form>
      )}
    </main>
  );
}
