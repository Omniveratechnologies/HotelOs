import { z } from "zod";
import { FEATURE_KEYS } from "#/modules/subscriptions/constants/planFeatures.js";
import { MAX_PLANS_PER_PROPERTY, MAX_PROPERTIES } from "./constants.js";

const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(128, "Password is too long")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[0-9]/, "Password must include a number");

const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:MM");

const planSelectionSchema = z.object({
  planCode: z.string().trim().min(1).max(60),
  outletCount: z.number().int().min(1).max(50).default(1),
});

const propertySchema = z.object({
  businessType: z.enum(["HOTEL", "RESTAURANT", "BOTH"]),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(150),
  phone: z.string().trim().max(20).default(""),
  address: z.string().trim().max(250).default(""),
  city: z.string().trim().max(80).default(""),
  state: z.string().trim().max(80).default(""),
  pincode: z.string().trim().max(20).default(""),
  gstin: z.string().trim().max(20).default(""),
  checkInTime: timeSchema.default("14:00"),
  checkOutTime: timeSchema.default("12:00"),
  taxPercent: z.number().min(0).max(100).default(12),
  plans: z.array(planSelectionSchema).min(1).max(MAX_PLANS_PER_PROPERTY),
});

const commonCartSchema = {
  billingCycle: z.enum(["MONTHLY", "ANNUAL"]),
  offerCode: z.string().trim().max(40).optional().nullable().default(null),
  properties: z.array(propertySchema).min(1).max(MAX_PROPERTIES),
};

// A quote is computed from plan selections alone; name/email are collected in
// step 2 and only validated by the checkout endpoint.
const quotePropertySchema = propertySchema.extend({
  name: z.string().trim().max(120).default(""),
  email: z.string().trim().max(150).default(""),
});

export const onboardingQuoteBodySchema = z.object({
  ...commonCartSchema,
  properties: z.array(quotePropertySchema).min(1).max(MAX_PROPERTIES),
});

export const onboardingCheckoutBodySchema = z
  .object({
    ...commonCartSchema,
    owner: z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().max(150),
      username: z
        .string()
        .trim()
        .min(3)
        .max(30)
        .regex(/^[a-zA-Z0-9_.-]+$/, "Username contains invalid characters"),
      password: passwordSchema,
      confirmPassword: z.string(),
    }),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "You must accept the terms to continue" }),
    }),
  })
  .refine((data) => data.owner.password === data.owner.confirmPassword, {
    path: ["owner", "confirmPassword"],
    message: "Passwords do not match",
  })
  .refine(
    (data) => data.properties.every((p) => p.checkInTime !== p.checkOutTime),
    {
      path: ["properties"],
      message: "Check-in and check-out times must differ",
    },
  );

export const onboardingTokenParamsSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid checkout token"),
});

export const onboardingVerifyBodySchema = z.object({
  cfOrderId: z.string().trim().min(1),
});

// Kept exported for tests that validate canonical keys are never widened here.
export const ONBOARDING_ALLOWED_FEATURE_KEYS = FEATURE_KEYS;
