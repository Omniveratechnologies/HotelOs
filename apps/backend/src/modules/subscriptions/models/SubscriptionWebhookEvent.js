import mongoose from "mongoose";

// Idempotency ledger for Cashfree subscription webhooks. A webhook can be
// retried by Cashfree; recording the event once prevents double activation
// and double offer redemption.
const subscriptionWebhookEventSchema = new mongoose.Schema(
  {
    eventKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    eventType: {
      type: String,
      default: "",
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
);

export default mongoose.model(
  "SubscriptionWebhookEvent",
  subscriptionWebhookEventSchema,
);
