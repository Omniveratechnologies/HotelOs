import mongoose from "mongoose";

const lineItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
    planCode: { type: String, default: null },
    quantity: { type: Number, default: 1 },
    unitPrice: { type: Number, required: true },
    amount: { type: Number, required: true },
  },
  { _id: false },
);

const subscriptionInvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HotelSubscription",
      default: null,
    },
    pmsPlanCode: { type: String, default: null },
    posPlanCode: { type: String, default: null },
    posOutletCount: { type: Number, default: 0 },
    billingCycle: {
      type: String,
      enum: ["MONTHLY", "ANNUAL", "CUSTOM"],
      default: "MONTHLY",
    },
    lineItems: { type: [lineItemSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    offerCode: { type: String, default: null },
    offerRedeemed: { type: Boolean, default: false },
    intent: {
      type: String,
      enum: ["NEW", "RENEW", "EXTEND", "UPGRADE", "DOWNGRADE"],
      default: "NEW",
    },
    creditAmount: { type: Number, default: 0 },
    effectiveFrom: { type: Date, default: null },
    paymentMode: { type: String, default: "" },
    gstPercent: { type: Number, default: 18 },
    gstAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    gateway: {
      type: String,
      enum: ["CASHFREE", "OFFLINE", "WAIVED"],
      default: "CASHFREE",
    },
    cfOrderId: { type: String, default: null, index: true },
    cfPaymentId: { type: String, default: null },
    paymentSessionId: { type: String, default: null },
    status: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED", "VOID"],
      default: "PENDING",
      index: true,
    },
    periodStart: { type: Date, default: null },
    periodEnd: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    deviceSummary: { type: String, default: "" },
    taxAndThirdPartyNotes: {
      type: String,
      default:
        "Software subscription total excludes third-party service charges (SMS, WhatsApp, payment gateway, OTA). GST @ 18% applied.",
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model("SubscriptionInvoice", subscriptionInvoiceSchema);
