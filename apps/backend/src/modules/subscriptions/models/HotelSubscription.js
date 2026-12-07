import mongoose from "mongoose";

const includedDeviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    model: { type: String, default: "" },
    quantity: { type: Number, default: 1, min: 1 },
  },
  { _id: false },
);

const customPricingSchema = new mongoose.Schema(
  {
    agreedMonthlyAmount: { type: Number, default: 0, min: 0 },
    agreedAnnualAmount: { type: Number, default: 0, min: 0 },
    setupFee: { type: Number, default: 0, min: 0 },
    includedDevices: { type: [includedDeviceSchema], default: [] },
    warrantyTerms: { type: String, default: "" },
    installationScope: { type: String, default: "" },
    thirdPartyChargesNote: {
      type: String,
      default:
        "Third-party charges (SMS, WhatsApp, payment gateway, OTA services) are billed separately.",
    },
    taxNote: {
      type: String,
      default: "18% GST applicable as per prevailing tax laws.",
    },
  },
  { _id: false },
);

const limitOverridesSchema = new mongoose.Schema(
  {
    maxRooms: { type: Number, default: null },
    maxOutlets: { type: Number, default: null },
    maxUsers: { type: Number, default: null },
    maxProperties: { type: Number, default: null },
  },
  { _id: false },
);

const hotelSubscriptionSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      unique: true,
    },
    pmsPlanCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
    },
    posPlanCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
    },
    posOutletCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    billingCycle: {
      type: String,
      enum: ["MONTHLY", "ANNUAL", "CUSTOM"],
      default: "MONTHLY",
    },
    status: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "TRIAL",
        "ACTIVE",
        "GRACE",
        "EXPIRED",
        "SUSPENDED",
        "CANCELLED",
      ],
      default: "ACTIVE",
      index: true,
    },
    activationMode: {
      type: String,
      enum: ["DIRECT_ADMIN", "CASHFREE_CHECKOUT"],
      default: "DIRECT_ADMIN",
    },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    appliedOfferCode: { type: String, default: null },
    customPricing: {
      type: customPricingSchema,
      default: () => ({}),
    },
    limitOverrides: {
      type: limitOverridesSchema,
      default: () => ({}),
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    notes: { type: String, default: "" },
    // Queued downgrade: the lower plan starts at the current paid expiry.
    queuedPlan: {
      pmsPlanCode: { type: String, default: null },
      posPlanCode: { type: String, default: null },
      posOutletCount: { type: Number, default: 0 },
      billingCycle: { type: String, default: null },
      effectiveFrom: { type: Date, default: null },
      invoiceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubscriptionInvoice",
        default: null,
      },
    },
    activeInvoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubscriptionInvoice",
      default: null,
    },
    renewalNotifiedAt: { type: Date, default: null },
    expiryNotifiedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// `hotelId` is unique on the field itself: one subscription document per hotel.
// The CAS guard in activatePaidInvoice prevents concurrent webhook/verify/retry
// calls from activating it twice.

export default mongoose.model("HotelSubscription", hotelSubscriptionSchema);
