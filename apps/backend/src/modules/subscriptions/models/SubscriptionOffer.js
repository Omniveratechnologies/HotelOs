import mongoose from "mongoose";

const subscriptionOfferSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    discountType: {
      type: String,
      enum: ["PERCENT", "FLAT"],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    applicablePlanCodes: {
      type: [String],
      default: [], // empty = applies to all fixed plans
    },
    validFrom: { type: Date, default: null },
    validUntil: { type: Date, default: null },
    maxRedemptions: { type: Number, default: null },
    usedCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model("SubscriptionOffer", subscriptionOfferSchema);
