import mongoose from "mongoose";

const platformPaymentSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "CASHFREE" },
    cashfreeAppId: { type: String, default: "" },
    cashfreeSecretKeyEncrypted: { type: String, default: "" },
    cashfreeWebhookSecretEncrypted: { type: String, default: "" },
    cashfreeEnv: {
      type: String,
      enum: ["sandbox", "production"],
      default: "sandbox",
    },
    cashfreeApiVersion: { type: String, default: "" },
    lastTestedAt: { type: Date, default: null },
    lastTestResult: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model(
  "PlatformPaymentSettings",
  platformPaymentSettingsSchema,
);
