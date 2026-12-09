import mongoose from "mongoose";

const outletSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["RESTAURANT", "CAFE", "BAR", "ROOM_SERVICE", "KITCHEN"],
      default: "RESTAURANT",
    },
    description: {
      type: String,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

outletSchema.index({ hotelId: 1, code: 1 }, { unique: true });

export default mongoose.model("Outlet", outletSchema);
