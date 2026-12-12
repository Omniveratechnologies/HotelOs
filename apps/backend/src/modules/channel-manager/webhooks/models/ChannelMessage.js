import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, default: null },
    path: { type: String, default: null },
    mime_type: { type: String, default: null },
  },
  { _id: false },
);

const channelMessageSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      default: null,
      index: true,
    },
    hotelCode: { type: String, default: null, index: true },
    channel: { type: String, required: true, index: true },
    bookingId: { type: String, default: null },
    conversationId: { type: String, required: true, index: true },
    // Aiosell's unique message id — the de-dupe key for webhook deliveries.
    messageId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    guestDetails: {
      name: { type: String, default: null },
      phone: { type: String, default: null },
      email: { type: String, default: null },
    },
    attachments: { type: [attachmentSchema], default: [] },
    messageType: { type: String, default: null },
    timeSent: { type: Date, default: null },
    content: { type: String, default: "" },
    senderId: { type: String, default: null },
    senderType: { type: String, default: null },
    raw: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

channelMessageSchema.index({ hotelId: 1, conversationId: 1, timeSent: -1 });

const ChannelMessage =
  mongoose.models.ChannelMessage ||
  mongoose.model("ChannelMessage", channelMessageSchema);

export default ChannelMessage;
