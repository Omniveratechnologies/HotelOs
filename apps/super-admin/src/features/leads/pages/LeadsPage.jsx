import { useState } from "react";
import { ExternalLink, Search, UserRound } from "lucide-react";
import { Button, DetailDrawer, Header, Input } from "@hotelos/ui/components";
import Badge from "../../../components/ui/Badge.jsx";
import { EmptyState, TableSkeleton } from "../../../components/ui/States.jsx";
import { formatDate } from "../../subscriptions/utils/subscriptionUi.js";
import { useLeadMutations, useLeads } from "../hooks/useLeads.js";

const MARKETING_URL =
  (typeof process !== "undefined" && process.env?.VITE_MARKETING_URL) ||
  import.meta.env?.VITE_MARKETING_URL ||
  "http://localhost:3000";

const STATUS_OPTIONS = ["NEW", "CONTACTED", "CONVERTED", "CLOSED"];
const STATUS_VARIANT = {
  NEW: "neutral",
  CONTACTED: "expiring_soon",
  CONVERTED: "active",
  CLOSED: "deactivated",
};
const PURPOSE_VARIANT = {
  BUY_HOTELOS: "active",
  NEXUS_QUOTE: "expiring_soon",
  DEMO: "low",
  SUPPORT: "in_progress",
  NEWSLETTER: "neutral",
};
const PURPOSE_LABEL = { BUY_HOTELOS: "Buy HotelOS" };
const CONTACT_LABEL = { WHATSAPP: "WhatsApp" };
const FIELD =
  "border-surface-200 w-full rounded-xl border px-3 py-2 text-sm outline-none";

function formatEnumLabel(value) {
  if (!value) return "—";
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function ContextItem({ label, children }) {
  return (
    <div className="min-w-0">
      <span className="text-brand-500 block text-[10px] font-semibold tracking-wide uppercase">
        {label}
      </span>
      <span className="text-brand-900 block truncate text-xs">{children}</span>
    </div>
  );
}

export default function LeadsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState({ status: "NEW", notes: "" });
  const [message, setMessage] = useState("");

  const filters = { search, status, source };
  const { leads = [], isLoading, error } = useLeads(filters);
  const { updateLead } = useLeadMutations();

  const selected = leads.find((lead) => lead._id === selectedId) || null;
  const newCount = leads.filter((lead) => lead.status === "NEW").length;

  const openLead = (lead) => {
    setSelectedId(lead._id);
    setDraft({ status: lead.status || "NEW", notes: lead.notes || "" });
    setMessage("");
  };

  const closeLead = () => {
    setSelectedId(null);
    setMessage("");
  };

  const save = async () => {
    if (!selected) return;
    setMessage("");
    try {
      await updateLead.mutateAsync({
        id: selected._id,
        payload: { status: draft.status, notes: draft.notes },
      });
      setMessage("Lead updated.");
    } catch (err) {
      setMessage(err?.message || "Could not update the lead.");
    }
  };

  return (
    <>
      <Header
        pageTitle="Leads"
        pageDescription={`${leads.length} lead${leads.length === 1 ? "" : "s"} captured · ${newCount} awaiting first contact`}
      />

      <main className="flex-1 space-y-5 px-6 py-8 lg:px-10">
        {(error || message) && !selected && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error || message}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search
              size={16}
              className="text-brand-700/60 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or phone…"
              className="pl-9"
              aria-label="Search leads"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border-surface-200 rounded-lg border bg-white px-3 py-2.5 text-sm"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <Input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Source (e.g. marketing)"
            className="max-w-[220px]"
            aria-label="Filter by source"
          />
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : leads.length === 0 ? (
          <EmptyState
            icon={UserRound}
            title={
              search || status || source ? "No matching leads" : "No leads yet"
            }
            description={
              search || status || source
                ? "Try a different search or filter."
                : "Marketing enquiries appear here as soon as they are submitted."
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Plan</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Created</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr
                    key={lead._id}
                    tabIndex={0}
                    onClick={() => openLead(lead)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") openLead(lead);
                    }}
                    className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
                  >
                    <td className="p-3 font-semibold text-slate-900">
                      {lead.name || "—"}
                      {lead.businessType && (
                        <span className="mt-0.5 block text-xs font-normal text-slate-500">
                          {lead.businessType}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600">{lead.email || "—"}</td>
                    <td className="p-3 text-slate-600">{lead.phone || "—"}</td>
                    <td className="p-3 text-slate-600">
                      {lead.planCode || "—"}
                    </td>
                    <td className="p-3 text-slate-600">{lead.source || "—"}</td>
                    <td className="p-3">
                      <Badge status={STATUS_VARIANT[lead.status] || "neutral"}>
                        {lead.status || "—"}
                      </Badge>
                    </td>
                    <td className="p-3 text-slate-600">
                      {formatDate(lead.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <DetailDrawer
        open={Boolean(selected)}
        onClose={closeLead}
        title={selected?.name || "Lead"}
        subtitle={[selected?.email, selected?.phone]
          .filter(Boolean)
          .join(" · ")}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button size="sm" onClick={save} disabled={updateLead.isPending}>
              {updateLead.isPending ? "Saving…" : "Save changes"}
            </Button>
            <a
              href={`${MARKETING_URL}/checkout`}
              target="_blank"
              rel="noreferrer"
              className="border-primary-200 text-primary-700 inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-sky-50"
            >
              Start onboarding <ExternalLink size={14} />
            </a>
          </div>
        }
      >
        {selected && (
          <div className="space-y-5">
            {message && (
              <div
                className={`rounded-lg p-3 text-xs ${
                  message === "Lead updated."
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {message}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-brand-500 block font-semibold uppercase">
                  Source
                </span>
                <span className="text-brand-900">{selected.source || "—"}</span>
              </div>
              <div>
                <span className="text-brand-500 block font-semibold uppercase">
                  Plan
                </span>
                <span className="text-brand-900">
                  {selected.planCode || "—"}
                </span>
              </div>
              <div>
                <span className="text-brand-500 block font-semibold uppercase">
                  Business type
                </span>
                <span className="text-brand-900">
                  {selected.businessType || "—"}
                </span>
              </div>
              <div>
                <span className="text-brand-500 block font-semibold uppercase">
                  Received
                </span>
                <span className="text-brand-900">
                  {formatDate(selected.createdAt)}
                </span>
              </div>
            </div>

            {/* Submission metadata from the enquiry form; read-only, unlike the
                workflow fields below. */}
            <div className="border-surface-200 rounded-xl border p-3">
              <p className="text-brand-500 mb-2 text-xs font-semibold uppercase">
                Lead context
              </p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3">
                <ContextItem label="Purpose">
                  {selected.purpose ? (
                    <Badge
                      status={PURPOSE_VARIANT[selected.purpose] || "neutral"}
                    >
                      {PURPOSE_LABEL[selected.purpose] ||
                        formatEnumLabel(selected.purpose)}
                    </Badge>
                  ) : (
                    "—"
                  )}
                </ContextItem>
                <ContextItem label="Preferred contact">
                  {CONTACT_LABEL[selected.preferredContact] ||
                    formatEnumLabel(selected.preferredContact)}
                </ContextItem>
                <ContextItem label="Time slot">
                  {formatEnumLabel(selected.preferredTimeSlot)}
                </ContextItem>
                <ContextItem label="Rooms">{selected.rooms ?? "—"}</ContextItem>
                <ContextItem label="Outlets">
                  {selected.outlets ?? "—"}
                </ContextItem>
                <ContextItem label="Devices">
                  {selected.devices ?? "—"}
                </ContextItem>
                <ContextItem label="Consent">
                  {selected.consent ? "Yes" : "No"}
                </ContextItem>
              </div>
            </div>

            <div>
              <span className="text-brand-500 block text-xs font-semibold uppercase">
                Message
              </span>
              <p className="border-surface-200 mt-1 rounded-xl border bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-700">
                {selected.message || "No message submitted."}
              </p>
            </div>

            <div>
              <label
                className="text-brand-900 mb-1.5 block text-sm font-semibold"
                htmlFor="lead-status"
              >
                Status
              </label>
              <select
                id="lead-status"
                className={FIELD}
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value })}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {selected.convertedAt && (
                <p className="mt-1 text-xs text-emerald-700">
                  Converted on {formatDate(selected.convertedAt)}
                </p>
              )}
            </div>

            <div>
              <label
                className="text-brand-900 mb-1.5 block text-sm font-semibold"
                htmlFor="lead-notes"
              >
                Internal notes
              </label>
              <textarea
                id="lead-notes"
                rows={6}
                className={FIELD}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Call outcome, interest, next steps…"
              />
            </div>
          </div>
        )}
      </DetailDrawer>
    </>
  );
}
