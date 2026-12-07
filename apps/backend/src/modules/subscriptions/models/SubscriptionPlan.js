import mongoose from "mongoose";
import { FEATURE_KEYS } from "../constants/planFeatures.js";

const planLimitsSchema = new mongoose.Schema(
  {
    maxRooms: { type: Number, default: null }, // null = unlimited
    maxOutlets: { type: Number, default: null },
    maxUsers: { type: Number, default: null },
    maxProperties: { type: Number, default: 1 },
  },
  { _id: false },
);

const subscriptionPlanSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    family: {
      type: String,
      enum: ["HOTELOS", "NEXUS"],
      required: true,
    },
    businessType: {
      type: String,
      enum: ["HOTEL", "RESTAURANT"],
      required: true,
    },
    pricingModel: {
      type: String,
      enum: ["FIXED", "CUSTOM"],
      required: true,
    },
    monthlyPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    annualDiscountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    isPerOutlet: {
      type: Boolean,
      default: false,
    },
    devicesIncluded: {
      type: Boolean,
      default: false,
    },
    deviceComponents: {
      type: [String],
      default: [],
    },
    limits: {
      type: planLimitsSchema,
      default: () => ({}),
    },
    features: {
      type: [String],
      enum: FEATURE_KEYS,
      default: [],
    },
    includedHighlights: {
      type: [String],
      default: [],
    },
    suitableFor: { type: String, default: "" },
    recommendedFor: { type: String, default: "" },
    badge: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    isPublic: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    // Days after the paid period ends during which the property keeps access
    // but shows a renewal warning. After this window the hotel is deactivated.
    graceDays: { type: Number, default: 0, min: 0, max: 365 },
  },
  { timestamps: true },
);

subscriptionPlanSchema.index({ family: 1, businessType: 1, sortOrder: 1 });

export default mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
