import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: "", trim: true },
    businessType: {
      type: String,
      enum: ["HOTEL", "RESTAURANT", "BOTH", "OTHER"],
      default: "HOTEL",
    },
    planCode: { type: String, default: "", trim: true },
    message: { type: String, default: "", trim: true },
    source: { type: String, default: "marketing", trim: true },
    checkoutToken: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
    convertedAt: { type: Date, default: null },
    purpose: {
      type: String,
      enum: ["BUY_HOTELOS", "NEXUS_QUOTE", "DEMO", "SUPPORT", "NEWSLETTER"],
      default: "DEMO",
      index: true,
    },
    rooms: { type: Number, default: 0 },
    outlets: { type: Number, default: 0 },
    devices: { type: Number, default: 0 },
    preferredContact: {
      type: String,
      enum: ["EMAIL", "PHONE", "WHATSAPP"],
      default: "EMAIL",
    },
    preferredTimeSlot: { type: String, default: null },
    consent: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["NEW", "CONTACTED", "CONVERTED", "CLOSED"],
      default: "NEW",
    },
  },
  { timestamps: true },
);

leadSchema.index({ createdAt: -1 });

export default mongoose.model("Lead", leadSchema);
