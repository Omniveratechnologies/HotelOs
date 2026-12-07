import { z } from "zod";
import { mongoIdSchema } from "#/shared/schemas/common.js";
import { FEATURE_KEYS } from "./constants/planFeatures.js";

const planLimitsSchema = z.object({
  maxRooms: z.number().int().min(0).nullable().optional(),
  maxOutlets: z.number().int().min(0).nullable().optional(),
  maxUsers: z.number().int().min(0).nullable().optional(),
  maxProperties: z.number().int().min(1).nullable().optional(),
});

export const createPlanBodySchema = z.object({
  code: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(120),
  family: z.enum(["HOTELOS", "NEXUS"]),
  businessType: z.enum(["HOTEL", "RESTAURANT"]),
  pricingModel: z.enum(["FIXED", "CUSTOM"]),
  monthlyPrice: z.number().min(0).default(0),
  annualDiscountPercent: z.number().min(0).max(100).default(0),
  isPerOutlet: z.boolean().default(false),
  devicesIncluded: z.boolean().default(false),
  deviceComponents: z.array(z.string().trim()).default([]),
  limits: planLimitsSchema.default({}),
  features: z.array(z.enum(FEATURE_KEYS)).default([]),
  includedHighlights: z.array(z.string().trim()).default([]),
  suitableFor: z.string().trim().optional().default(""),
  recommendedFor: z.string().trim().optional().default(""),
  badge: z.string().trim().optional().default(""),
  isActive: z.boolean().default(true),
  isPublic: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  graceDays: z.number().int().min(0).max(365).default(0),
});

export const updatePlanBodySchema = createPlanBodySchema.partial();

export const platformGatewayBodySchema = z.object({
  cashfreeAppId: z.string().trim().max(120).optional(),
  cashfreeSecretKey: z.string().trim().max(300).optional(),
  cashfreeWebhookSecret: z.string().trim().max(300).optional(),
  cashfreeEnv: z.enum(["sandbox", "production"]).optional(),
  cashfreeApiVersion: z.string().trim().max(30).optional(),
});

export const createOfferBodySchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().optional().default(""),
  discountType: z.enum(["PERCENT", "FLAT"]),
  discountValue: z.number().min(0),
  applicablePlanCodes: z.array(z.string().trim()).default([]),
  validFrom: z.coerce.date().nullable().optional(),
  validUntil: z.coerce.date().nullable().optional(),
  maxRedemptions: z.number().int().min(1).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const updateOfferBodySchema = createOfferBodySchema.partial();

export const upsertHotelSubscriptionBodySchema = z.object({
  pmsPlanCode: z.string().trim().nullable().optional(),
  posPlanCode: z.string().trim().nullable().optional(),
  posOutletCount: z.number().int().min(0).default(0),
  billingCycle: z.enum(["MONTHLY", "ANNUAL", "CUSTOM"]).default("MONTHLY"),
  status: z
    .enum([
      "PENDING_PAYMENT",
      "TRIAL",
      "ACTIVE",
      "GRACE",
      "EXPIRED",
      "SUSPENDED",
      "CANCELLED",
    ])
    .optional(),
  activationMode: z
    .enum(["DIRECT_ADMIN", "CASHFREE_CHECKOUT"])
    .default("DIRECT_ADMIN"),
  startDate: z.coerce.date().nullable().optional(),
  endDate: z.coerce.date().nullable().optional(),
  offerCode: z.string().trim().nullable().optional(),
  customPricing: z
    .object({
      agreedMonthlyAmount: z.number().min(0).optional(),
      agreedAnnualAmount: z.number().min(0).optional(),
      setupFee: z.number().min(0).optional(),
      includedDevices: z
        .array(
          z.object({
            name: z.string().trim().min(1),
            model: z.string().trim().optional().default(""),
            quantity: z.number().int().min(1).default(1),
          }),
        )
        .optional(),
      warrantyTerms: z.string().trim().optional(),
      installationScope: z.string().trim().optional(),
      thirdPartyChargesNote: z.string().trim().optional(),
      taxNote: z.string().trim().optional(),
    })
    .optional(),
  limitOverrides: planLimitsSchema.optional(),
  notes: z.string().trim().optional(),
});

export const paymentLinkBodySchema = z.object({
  pmsPlanCode: z.string().trim().nullable().optional(),
  posPlanCode: z.string().trim().nullable().optional(),
  posOutletCount: z.number().int().min(0).default(0),
  billingCycle: z.enum(["MONTHLY", "ANNUAL", "CUSTOM"]).default("MONTHLY"),
  offerCode: z.string().trim().nullable().optional(),
  intent: z
    .enum(["NEW", "RENEW", "EXTEND", "UPGRADE", "DOWNGRADE"])
    .default("NEW"),
});

export const markPaidBodySchema = z.object({
  transactionId: z
    .string()
    .trim()
    .min(1, "Transaction / reference ID is required"),
  paymentMode: z
    .enum(["OFFLINE", "CASH", "UPI", "BANK_TRANSFER", "ONLINE"])
    .default("OFFLINE"),
  notes: z.string().trim().optional().default(""),
  amount: z.number().min(0).optional(),
});

export const checkoutSubscriptionBodySchema = z.object({
  pmsPlanCode: z.string().trim().nullable().optional(),
  posPlanCode: z.string().trim().nullable().optional(),
  posOutletCount: z.number().int().min(0).default(0),
  billingCycle: z.enum(["MONTHLY", "ANNUAL"]).default("MONTHLY"),
  offerCode: z.string().trim().nullable().optional(),
  invoiceId: mongoIdSchema.optional(),
  intent: z
    .enum(["NEW", "RENEW", "EXTEND", "UPGRADE", "DOWNGRADE"])
    .default("NEW"),
});

export const verifySubscriptionPaymentBodySchema = z.object({
  invoiceId: mongoIdSchema.optional(),
  cfOrderId: z.string().trim().min(1),
});

export const validateOfferBodySchema = z.object({
  pmsPlanCode: z.string().trim().nullable().optional(),
  posPlanCode: z.string().trim().nullable().optional(),
  posOutletCount: z.number().int().min(0).default(0),
  billingCycle: z.enum(["MONTHLY", "ANNUAL"]).default("MONTHLY"),
  offerCode: z.string().trim().optional(),
  intent: z
    .enum(["NEW", "RENEW", "EXTEND", "UPGRADE", "DOWNGRADE"])
    .default("NEW"),
});
