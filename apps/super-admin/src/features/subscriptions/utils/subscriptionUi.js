export const SUB_FILTERS = [
  { key: "all", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PENDING_PAYMENT", label: "Pending Payment" },
  { key: "TRIAL", label: "Trial" },
  { key: "EXPIRED", label: "Expired" },
  { key: "SUSPENDED", label: "Suspended" },
];

export function formatDate(date) {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function toInputDate(date) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().split("T")[0];
}

export function statusVariant(status) {
  switch (status) {
    case "ACTIVE":
    case "PAID":
      return "active";
    case "PENDING_PAYMENT":
    case "PENDING":
    case "TRIAL":
    case "GRACE":
      return "expiring_soon";
    case "EXPIRED":
    case "SUSPENDED":
    case "FAILED":
    case "CANCELLED":
    case "VOID":
      return "deactivated";
    default:
      return "neutral";
  }
}

export const EMPTY_SUB_FORM = {
  pmsPlanCode: "",
  posPlanCode: "",
  posOutletCount: 1,
  billingCycle: "MONTHLY",
  activationMode: "DIRECT_ADMIN",
  intent: "NEW",
  status: "ACTIVE",
  startDate: "",
  endDate: "",
  offerCode: "",
  paymentMethod: "CASHFREE",
  transactionId: "",
  paymentNotes: "",
  agreedMonthlyAmount: 0,
  agreedAnnualAmount: 0,
  setupFee: 0,
  includedDevices: "",
  warrantyTerms: "",
  installationScope: "",
  thirdPartyChargesNote: "",
  taxNote: "",
  maxRooms: "",
  maxOutlets: "",
  maxUsers: "",
};

export function subscriptionToForm(subscription = {}) {
  const pricing = subscription.customPricing || {};
  return {
    ...EMPTY_SUB_FORM,
    pmsPlanCode: subscription.pmsPlan?.code || "",
    posPlanCode: subscription.posPlan?.code || "",
    posOutletCount:
      subscription.posOutletCount || (subscription.posPlan ? 1 : 1),
    billingCycle: subscription.billingCycle || "MONTHLY",
    activationMode: subscription.activationMode || "DIRECT_ADMIN",
    intent: "NEW",
    status: subscription.status || "ACTIVE",
    startDate: toInputDate(subscription.startDate),
    endDate: toInputDate(subscription.endDate),
    offerCode: subscription.appliedOfferCode || "",
    agreedMonthlyAmount: pricing.agreedMonthlyAmount || 0,
    agreedAnnualAmount: pricing.agreedAnnualAmount || 0,
    setupFee: pricing.setupFee || 0,
    includedDevices: (pricing.includedDevices || [])
      .map(
        (d) =>
          `${d.name}${d.model ? ` | ${d.model}` : ""} | ${d.quantity ?? 1}`,
      )
      .join("\n"),
    warrantyTerms: pricing.warrantyTerms || "",
    installationScope: pricing.installationScope || "",
    thirdPartyChargesNote: pricing.thirdPartyChargesNote || "",
    taxNote: pricing.taxNote || "",
    maxRooms: subscription.limitOverrides?.maxRooms ?? "",
    maxOutlets: subscription.limitOverrides?.maxOutlets ?? "",
    maxUsers: subscription.limitOverrides?.maxUsers ?? "",
  };
}

export function formToSubscriptionPayload(form) {
  const isNexus =
    String(form.pmsPlanCode).startsWith("NEXUS") ||
    String(form.posPlanCode).startsWith("NEXUS");
  const intent = Array.isArray(form.intent) ? form.intent[0] : form.intent;

  return {
    pmsPlanCode: form.pmsPlanCode || null,
    posPlanCode: form.posPlanCode || null,
    posOutletCount: form.posPlanCode
      ? Math.max(1, Number(form.posOutletCount || 1))
      : 0,
    billingCycle: form.billingCycle,
    activationMode: form.activationMode,
    intent: intent || "NEW",
    status: form.status,
    startDate: form.startDate || null,
    endDate: form.endDate || null,
    offerCode: form.offerCode || null,
    ...(isNexus
      ? {
          customPricing: {
            agreedMonthlyAmount: Number(form.agreedMonthlyAmount || 0),
            agreedAnnualAmount: Number(form.agreedAnnualAmount || 0),
            setupFee: Number(form.setupFee || 0),
            includedDevices: String(form.includedDevices || "")
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => {
                const [name, model, qty] = line
                  .split("|")
                  .map((part) => part.trim());
                return {
                  name,
                  model: model || "",
                  quantity: Math.max(1, Number(qty || 1)),
                };
              }),
            warrantyTerms: form.warrantyTerms,
            installationScope: form.installationScope,
            thirdPartyChargesNote: form.thirdPartyChargesNote,
            taxNote: form.taxNote,
          },
        }
      : {}),
    limitOverrides: {
      maxRooms: form.maxRooms === "" ? null : Number(form.maxRooms),
      maxOutlets: form.maxOutlets === "" ? null : Number(form.maxOutlets),
      maxUsers: form.maxUsers === "" ? null : Number(form.maxUsers),
    },
  };
}
