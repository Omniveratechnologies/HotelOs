import React from "react";

/**
 * Error codes emitted by the tenant subscription middleware when a property is
 * no longer allowed to use operational APIs.
 */
const SUBSCRIPTION_ERROR_CODES = new Set([
  "SUBSCRIPTION_EXPIRED",
  "SUBSCRIPTION_INACTIVE",
  "SUBSCRIPTION_SUSPENDED",
  "SUBSCRIPTION_CANCELLED",
  "SUBSCRIPTION_NOT_FOUND",
]);

/**
 * Best-effort extraction of owner contact details from an API error.
 *
 * Some api clients keep the raw response body on the error, others only keep
 * `message`. This helper handles both without introducing any new request.
 *
 * @param {unknown} error - Error thrown by an API client.
 * @returns {{email?: string, phone?: string, name?: string}} Contact details.
 */
function parseContactFromMessage(message = "") {
  const text = String(message || "");
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  const phone = text
    .match(/\+?\d[\d\s().-]{6,}\d/g)
    ?.map((value) => value.trim())
    .find((value) => value.replace(/\D/g, "").length >= 8);
  return {
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
  };
}

/**
 * Detects "subscription is no longer active" API errors and normalises the
 * useful bits (status, owner contact, friendly message) for UI consumers.
 *
 * @param {unknown} error - Error thrown by an API client.
 * @returns {{code: string, status?: string, message: string, ownerContact: object}|null}
 */
export function getSubscriptionBlockInfo(error) {
  if (!error || typeof error !== "object") return null;

  const code =
    error.errorCode ||
    error.code ||
    error.response?.data?.code ||
    error.error?.code ||
    "";
  const message = String(error.message || "");
  const hasCode = SUBSCRIPTION_ERROR_CODES.has(code);
  const hasMessage =
    /subscription (?:has ended|is inactive|is suspended|is expired|is not active)/i.test(
      message,
    ) || /subscription (?:payment is pending|expires in)/i.test(message);

  if (!hasCode && !hasMessage) return null;

  const rawContact =
    error.ownerContact ||
    error.errorDetails?.ownerContact ||
    error.details?.ownerContact ||
    error.response?.data?.ownerContact ||
    {};
  const parsed = parseContactFromMessage(message);

  return {
    code,
    status:
      error.subscriptionStatus || error.response?.data?.subscriptionStatus,
    message,
    ownerContact: {
      name: rawContact.name,
      email: rawContact.email || parsed.email,
      phone: rawContact.phone || parsed.phone,
    },
  };
}

/**
 * Statuses where operational access is paused and only Billing/profile should
 * remain reachable.
 *
 * @param {string|undefined} status - Entitlement status.
 * @returns {boolean}
 */
export function isSubscriptionInactive(status) {
  return ["EXPIRED", "SUSPENDED", "CANCELLED"].includes(status);
}

// Inline styles keep this screen calm and branded even in tenant apps that do
// not ship the shared Tailwind preset (guest portal, table ordering, kiosk).
const BRAND = "#0f1f3d";
const MUTED = "#6b7280";
const EMPTY_CONTACT = {};
const cardStyle = {
  position: "relative",
  width: "100%",
  maxWidth: 480,
  overflow: "hidden",
  borderRadius: 24,
  border: "1px solid #e5e7eb",
  background: "#fff",
  padding: "32px 28px",
  textAlign: "center",
  boxShadow: "0 12px 40px rgba(15, 31, 61, 0.08)",
};
const pageStyle = {
  display: "flex",
  minHeight: "100vh",
  width: "100%",
  alignItems: "center",
  justifyContent: "center",
  background: "#faf8f4",
  padding: 24,
  boxSizing: "border-box",
};
const linkStyle = { color: BRAND, textDecoration: "underline" };
const buttonLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  border: "1px solid #e5e7eb",
  borderRadius: 12,
  padding: "10px 16px",
  color: BRAND,
  fontSize: 14,
  fontWeight: 600,
  textDecoration: "none",
};

const MailIcon = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4 shrink-0"
  >
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);

const PhoneIcon = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4 shrink-0"
  >
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
  </svg>
);

/**
 * Friendly, calm full-page (or card-sized) renewal screen shown when a
 * property's subscription has ended. Staff cannot renew from this screen —
 * they are pointed at the owner/manager, while owners are told where to sign
 * in to renew instantly.
 *
 * @param {Object} props - Component properties.
 * @param {{name?: string, email?: string, phone?: string}} [props.ownerContact]
 * @param {string} [props.hotelName]
 * @param {string} [props.message] - Optional server-provided friendly message.
 * @param {string} [props.loginHref]
 * @param {string} [props.loginLabel]
 * @param {boolean} [props.fullPage]
 * @param {string} [props.className]
 * @returns {import("react").ReactElement}
 */
export function SubscriptionExpiredScreen({
  ownerContact = EMPTY_CONTACT,
  hotelName,
  message,
  loginHref = "/login",
  loginLabel = "Back to login",
  fullPage = true,
  className = "",
}) {
  const contact = ownerContact || EMPTY_CONTACT;
  const email = contact.email || "";
  const phone = contact.phone || "";
  const managerName =
    contact.name && !/owner|manager/i.test(contact.name)
      ? ` (${contact.name})`
      : "";

  let contactNode = "the owner or manager";
  if (email || phone) {
    const links = [];
    if (email) {
      links.push(
        <a
          key="email"
          href={`mailto:${email}`}
          style={linkStyle}
          className="text-brand-900 underline underline-offset-2 hover:no-underline"
        >
          {email}
        </a>,
      );
    }
    if (phone) {
      links.push(
        <a
          key="phone"
          href={`tel:${phone.replace(/[^\d+]/g, "")}`}
          style={linkStyle}
          className="text-brand-900 underline underline-offset-2 hover:no-underline"
        >
          {phone}
        </a>,
      );
    }
    contactNode = (
      <>
        the owner or manager{managerName} at {links[0]}
        {links[1] ? <> or {links[1]}</> : null}
      </>
    );
  } else if (managerName) {
    contactNode = `the owner or manager${managerName}`;
  }

  const card = (
    <div
      style={cardStyle}
      className={`relative w-full max-w-lg overflow-hidden rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-md sm:p-10 ${className}`}
    >
      <div className="bg-brand-900 absolute inset-x-0 top-0 h-1" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-emerald-50 opacity-70 blur-3xl"
      />

      <div className="relative">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            className="text-brand-900 h-8 w-8"
          >
            <path
              d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M9 20h6" strokeLinecap="round" />
          </svg>
        </div>

        <span className="text-brand-700/60 text-[11px] font-semibold tracking-widest uppercase">
          Subscription update
        </span>
        <h1
          style={{ color: BRAND, fontFamily: "Georgia, serif", marginTop: 12 }}
          className="font-display text-brand-900 mt-3 text-2xl font-bold sm:text-3xl"
        >
          Access is temporarily paused
        </h1>
        {hotelName && (
          <p className="text-brand-700/60 mt-1 text-sm">{hotelName}</p>
        )}

        <p
          style={{ color: "#374151", marginTop: 20, lineHeight: 1.7 }}
          className="text-brand-900/70 mt-5 text-sm leading-relaxed"
        >
          This property&apos;s subscription has ended. Please contact{" "}
          {contactNode} to renew access. Property owners can sign in and renew
          instantly in Billing.
        </p>

        {(email || phone) && (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {email && (
              <a
                href={`mailto:${email}`}
                style={buttonLinkStyle}
                className="border-surface-200 text-brand-900 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-gray-50"
              >
                <MailIcon /> Email owner
              </a>
            )}
            {phone && (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                style={buttonLinkStyle}
                className="border-surface-200 text-brand-900 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-gray-50"
              >
                <PhoneIcon /> Call owner
              </a>
            )}
          </div>
        )}

        {message && message.length < 220 && (
          <p className="text-brand-700/50 mt-5 text-xs italic">{message}</p>
        )}

        <div className="border-surface-200 mt-8 border-t pt-6">
          <a
            href={loginHref}
            style={{ color: MUTED, fontSize: 14, textDecoration: "underline" }}
            className="text-brand-700/60 hover:text-brand-900 text-sm font-medium underline underline-offset-4"
          >
            {loginLabel}
          </a>
        </div>
      </div>
    </div>
  );

  if (!fullPage) return card;

  return (
    <div
      style={pageStyle}
      className="bg-background-50 flex min-h-screen w-full items-center justify-center p-4 sm:p-6"
    >
      {card}
    </div>
  );
}

export default SubscriptionExpiredScreen;
