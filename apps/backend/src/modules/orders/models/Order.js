import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    foodItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FoodItem",
      required: true,
    },

    recipeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recipe",
      default: null,
    },

    name: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    addons: { type: [{ name: String, price: Number }], default: [] },
    specialInstructions: { type: String, default: null },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },

    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
    },

    items: {
      type: [orderItemSchema],
      required: true,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    paymentMethod: {
      type: String,
      enum: ["COD", "ONLINE"],
      default: "COD",
    },

    // Per-hotel online payment gateway details (Cashfree or Razorpay)
    paymentGateway: {
      type: String,
      enum: ["NONE", "CASHFREE", "RAZORPAY"],
      default: "NONE",
    },

    gatewayOrderId: {
      type: String,
      default: null,
    },

    gatewayPaymentId: {
      type: String,
      default: null,
    },

    paymentSessionId: {
      type: String,
      default: null,
    },

    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED"],
      default: "PENDING",
    },

    orderType: {
      type: String,
      enum: ["DINE_IN", "TAKEAWAY", "DELIVERY", "ROOM_SERVICE"],
      default: "ROOM_SERVICE", // keeps your existing Guest Dashboard orders unaffected
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      default: null,
    },
    couponCode: { type: String, default: null },
    discount: { type: Number, default: 0 },
    gst: { type: Number, default: 0 },
    notes: { type: String, default: null },

    status: {
      type: String,
      enum: [
        "NEW",
        "CONFIRMED",
        "PREPARING",
        "READY",
        "READY_TO_SERVE",
        "SERVED",
        "REJECTED",
        "CANCELLED",
      ],
      default: "NEW",
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null,
      index: true,
    },
    idempotencyKey: {
      type: String,
      default: null,
      index: true,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },

    readyToServeAt: {
      type: Date,
      default: null,
    },

    // Where the order originated (explicit source + derived display label).
    source: {
      type: String,
      enum: ["GUEST_APP", "TABLE_QR", "KITCHEN_MANUAL", "PHONE"],
      default: "GUEST_APP",
    },

    // Reason captured from the kitchen user for every status change.
    statusReason: {
      type: String,
      default: null,
    },
    statusChangedAt: {
      type: Date,
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    servedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

orderSchema.index({ hotelId: 1, createdAt: -1 });

export default mongoose.model("Order", orderSchema);
