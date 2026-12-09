import mongoose from "mongoose";
import { ONBOARDING_STATUS } from "../constants.js";

const onboardingCheckoutSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(ONBOARDING_STATUS),
      default: ONBOARDING_STATUS.PENDING,
      index: true,
    },
    reason: { type: String, default: "" },
    owner: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      username: { type: String, required: true, lowercase: true, trim: true },
    },
    // Dormant SUB_ADMIN created at checkout with a bcrypt-hashed password.
    // It is activated only after payment is verified.
    dormantUserId: { type: String, default: null },
    properties: {
      type: [
        {
          businessType: String,
          name: String,
          email: String,
          phone: String,
          address: String,
          city: String,
          state: String,
          pincode: String,
          gstin: String,
          checkInTime: String,
          checkOutTime: String,
          taxPercent: Number,
          plans: [
            {
              planCode: String,
              outletCount: Number,
            },
          ],
        },
      ],
      required: true,
    },
    billingCycle: {
      type: String,
      enum: ["MONTHLY", "ANNUAL"],
      default: "MONTHLY",
    },
    offerCode: { type: String, default: null },
    quote: {
      lineItems: { type: Array, default: [] },
      subtotal: { type: Number, default: 0 },
      discountAmount: { type: Number, default: 0 },
      gstPercent: { type: Number, default: 18 },
      gstAmount: { type: Number, default: 0 },
      totalAmount: { type: Number, default: 0 },
      perProperty: { type: Array, default: [] },
    },
    cfOrderId: { type: String, default: null, index: true },
    paymentSessionId: { type: String, default: null, select: false },
    attempts: { type: Number, default: 1 },
    expiresAt: { type: Date, required: true, index: true },
    paidAt: { type: Date, default: null },
    provisioningComplete: { type: Boolean, default: false },
    provisionedHotelIds: { type: [String], default: [] },
    provisionedUserId: { type: String, default: null },
    lastGatewayStatus: { type: String, default: null },
    leadCreated: { type: Boolean, default: false },
  },
  { timestamps: true },
);

onboardingCheckoutSchema.index({ createdAt: 1 });

export default mongoose.model("OnboardingCheckout", onboardingCheckoutSchema);
