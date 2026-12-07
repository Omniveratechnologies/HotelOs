import mongoose from "mongoose";

// One slot per marketing page. A slot keeps both sources so switching modes
// never destroys an uploaded file until Super Admin explicitly deletes it.
const videoSlotSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ["LINK", "UPLOAD"], default: "LINK" },
    linkUrl: { type: String, default: null },
    uploadKey: { type: String, default: null },
    fileName: { type: String, default: "" },
    contentType: { type: String, default: "" },
    size: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: null },
  },
  { _id: false },
);

const marketingVideoSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "VIDEOS" },
    home: { type: videoSlotSchema, default: () => ({}) },
    pms: { type: videoSlotSchema, default: () => ({}) },
    pos: { type: videoSlotSchema, default: () => ({}) },
    fallback: { type: videoSlotSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export default mongoose.model(
  "MarketingVideoSetting",
  marketingVideoSettingSchema,
);
