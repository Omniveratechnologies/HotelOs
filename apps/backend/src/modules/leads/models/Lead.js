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
