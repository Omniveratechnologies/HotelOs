// Types and small helpers shared by the self-serve checkout screens.

export type BillingCycle = "MONTHLY" | "ANNUAL";
export type BusinessType = "HOTEL" | "RESTAURANT" | "BOTH";

export const PMS_PLAN_CODES = [
  "HOTELOS_PMS_STARTER",
  "HOTELOS_PMS_GROWTH",
  "HOTELOS_PMS_ENTERPRISE",
] as const;
export const POS_PLAN_CODE = "HOTELOS_POS";
export const ALLOWED_PLAN_CODES: string[] = [...PMS_PLAN_CODES, POS_PLAN_CODE];

export interface PlanInfo {
  code: string;
  name: string;
  monthlyPrice: number;
  annualDiscountPercent: number;
  graceDays?: number;
}

// Used when /api/public-plans is unavailable. Never includes NEXUS plans.
export const FALLBACK_PLANS: Record<string, PlanInfo> = {
  HOTELOS_PMS_STARTER: {
    code: "HOTELOS_PMS_STARTER",
    name: "Starter Plan",
    monthlyPrice: 4999,
    annualDiscountPercent: 20,
    graceDays: 7,
  },
  HOTELOS_PMS_GROWTH: {
    code: "HOTELOS_PMS_GROWTH",
    name: "Growth Plan",
    monthlyPrice: 7999,
    annualDiscountPercent: 20,
    graceDays: 7,
  },
  HOTELOS_PMS_ENTERPRISE: {
    code: "HOTELOS_PMS_ENTERPRISE",
    name: "Enterprise Plan",
    monthlyPrice: 14999,
    annualDiscountPercent: 20,
    graceDays: 7,
  },
  HOTELOS_POS: {
    code: "HOTELOS_POS",
    name: "HotelOS POS",
    monthlyPrice: 2999,
    annualDiscountPercent: 0,
    graceDays: 7,
  },
};

export interface PlanSelection {
  /** null = POS-only checkout; an empty string is never a valid plan code. */
  pmsPlanCode: string | null;
  posPlanCode: string | null;
  outletCount: number;
}

export interface PropertyDraft {
  /** Client-only key for stable React lists; never sent to the backend. */
  id: string;
  businessType: BusinessType;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  checkInTime: string;
  checkOutTime: string;
  taxPercent: number;
}

export interface OwnerDraft {
  name: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export interface QuoteLineItem {
  description: string;
  planCode: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Quote {
  lineItems: QuoteLineItem[];
  subtotal: number;
  discountAmount: number;
  gstPercent: number;
  gstAmount: number;
  totalAmount: number;
  perProperty: Array<{
    index: number;
    propertyName: string;
    businessType: BusinessType;
    pmsPlanCode: string | null;
    posPlanCode: string | null;
    posOutletCount: number;
    lineItems: QuoteLineItem[];
    subtotal: number;
    discountAmount: number;
    gstAmount: number;
    totalAmount: number;
    offerCode?: string | null;
  }>;
}

export interface CheckoutResponse {
  token: string;
  orderId: string;
  paymentSessionId: string;
  environment: string;
  expiresAt: string;
  summary?: {
    totalAmount: number;
    gstAmount: number;
    subtotal: number;
    discountAmount: number;
    properties: number;
  };
}

export type CheckoutStatusValue =
  "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "EXPIRED";

/** Property shape accepted by the backend — the client-only `id` is never sent. */
export interface CartProperty {
  businessType: BusinessType;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  checkInTime: string;
  checkOutTime: string;
  taxPercent: number;
  plans: Array<{ planCode: string; outletCount: number }>;
}

export interface CheckoutStatus {
  token: string;
  status: CheckoutStatusValue;
  reason: string;
  orderId: string;
  expiresAt: string;
  attempts: number;
  billingCycle?: BillingCycle;
  offerCode?: string | null;
  owner: { name: string; email: string; username: string };
  properties: CartProperty[];
  quote: Quote;
  lastGatewayStatus?: string | null;
}

export interface CartPayload {
  billingCycle: BillingCycle;
  offerCode: string | null;
  properties: CartProperty[];
}

export function emptyOwner(): OwnerDraft {
  return {
    name: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  };
}

let nextPropertyId = 1;

export function emptyProperty(): PropertyDraft {
  return {
    id: `property-${nextPropertyId++}`,
    businessType: "HOTEL",
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    gstin: "",
    checkInTime: "14:00",
    checkOutTime: "12:00",
    taxPercent: 12,
  };
}

export function parsePlanQuery(
  raw: string | string[] | undefined,
): PlanSelection {
  const values = (Array.isArray(raw) ? raw : raw ? [raw] : [])
    .flatMap((part) => part.split(/[,\s+]+/))
    .map((code) => code.trim().toUpperCase())
    .filter((code) => ALLOWED_PLAN_CODES.includes(code));
  const pms = values.find((code) => PMS_PLAN_CODES.includes(code as never));
  // A POS-only query must stay POS-only; Starter is just the default when no
  // valid plan was supplied at all (e.g. someone opened /checkout bare).
  return {
    pmsPlanCode: pms ?? (values.length ? null : PMS_PLAN_CODES[0]),
    posPlanCode: values.includes(POS_PLAN_CODE) ? POS_PLAN_CODE : null,
    outletCount: 1,
  };
}

export function selectionToPlans(selection: PlanSelection): Array<{
  planCode: string;
  outletCount: number;
}> {
  // Only send plans that were actually chosen — never an empty PMS code.
  const plans: Array<{ planCode: string; outletCount: number }> = [];
  if (selection.pmsPlanCode) {
    plans.push({ planCode: selection.pmsPlanCode, outletCount: 1 });
  }
  if (selection.posPlanCode) {
    plans.push({
      planCode: selection.posPlanCode,
      outletCount: selection.outletCount,
    });
  }
  return plans;
}

export function buildCart(
  billingCycle: BillingCycle,
  offerCode: string,
  selections: PlanSelection[],
  properties: PropertyDraft[],
): CartPayload {
  return {
    billingCycle,
    offerCode: offerCode.trim() || null,
    properties: properties.map((property, index) => ({
      businessType: property.businessType,
      name: property.name,
      email: property.email,
      phone: property.phone,
      address: property.address,
      city: property.city,
      state: property.state,
      pincode: property.pincode,
      gstin: property.gstin,
      checkInTime: property.checkInTime,
      checkOutTime: property.checkOutTime,
      taxPercent: property.taxPercent,
      plans: selectionToPlans(selections[index]),
    })),
  };
}

export function money(value: number): string {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function planName(
  code: string | null | undefined,
  plans: Record<string, PlanInfo>,
): string {
  if (!code) return "—";
  return plans[code]?.name ?? FALLBACK_PLANS[code]?.name ?? code;
}

export function formatGrace(days: number): string {
  if (!days) return "No grace period";
  return `${days} day${days === 1 ? "" : "s"}`;
}

export interface PasswordStrength {
  score: number;
  label: string;
  checks: { length: boolean; upper: boolean; lower: boolean; digit: boolean };
}

export function passwordStrength(password: string): PasswordStrength {
  const checks = {
    length: password.length >= 12,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const labels = ["Very weak", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score], checks };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export function validateOwner(owner: OwnerDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (owner.name.trim().length < 2)
    errors.name = "Enter your full name (at least 2 characters).";
  if (!EMAIL_RE.test(owner.email.trim()))
    errors.email = "Enter a valid email address.";
  const username = owner.username.trim();
  if (
    username.length < 3 ||
    username.length > 30 ||
    !/^[a-zA-Z0-9_.-]+$/.test(username)
  ) {
    errors.username = "Use 3–30 letters, numbers, dots, dashes or underscores.";
  }
  const strength = passwordStrength(owner.password);
  if (owner.password.length > 128) {
    errors.password = "Password cannot exceed 128 characters.";
  } else if (strength.score !== 4) {
    errors.password =
      "Use at least 12 characters with upper case, lower case and a number.";
  }
  if (owner.confirmPassword !== owner.password)
    errors.confirmPassword = "Passwords do not match.";
  return errors;
}

export function validateProperty(
  property: PropertyDraft,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (property.name.trim().length < 2)
    errors.name = "Property name must be at least 2 characters.";
  if (!EMAIL_RE.test(property.email.trim()))
    errors.email = "Enter a valid property email address.";
  if (
    property.phone.trim() &&
    !/^[+\d][\d\s()-]{5,19}$/.test(property.phone.trim())
  ) {
    errors.phone = "Enter a valid phone number.";
  }
  if (!TIME_RE.test(property.checkInTime))
    errors.checkInTime = "Use HH:MM format.";
  if (!TIME_RE.test(property.checkOutTime))
    errors.checkOutTime = "Use HH:MM format.";
  if (property.checkInTime === property.checkOutTime) {
    errors.checkOutTime = "Check-out must differ from check-in.";
  }
  const tax = Number(property.taxPercent);
  if (!Number.isFinite(tax) || tax < 0 || tax > 100)
    errors.taxPercent = "Enter a tax rate between 0 and 100.";
  if (property.gstin.trim() && property.gstin.trim().length > 20) {
    errors.gstin = "GSTIN cannot exceed 20 characters.";
  }
  if (property.pincode.trim().length > 20)
    errors.pincode = "Pincode cannot exceed 20 characters.";
  return errors;
}

export function validateSelections(selections: PlanSelection[]): string | null {
  for (const selection of selections) {
    const validPms =
      selection.pmsPlanCode === null ||
      PMS_PLAN_CODES.includes(selection.pmsPlanCode as never);
    if (
      !validPms ||
      (!selection.pmsPlanCode && selection.posPlanCode !== POS_PLAN_CODE)
    ) {
      return "Choose a PMS plan, a POS plan, or both for every property.";
    }
    if (
      selection.posPlanCode &&
      (!Number.isInteger(selection.outletCount) ||
        selection.outletCount < 1 ||
        selection.outletCount > 50)
    ) {
      return "POS outlet count must be between 1 and 50.";
    }
  }
  return null;
}

export async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "message" in data
        ? String((data as { message: unknown }).message)
        : "Something went wrong. Please try again.";
    throw new Error(message);
  }
  return data as T;
}
