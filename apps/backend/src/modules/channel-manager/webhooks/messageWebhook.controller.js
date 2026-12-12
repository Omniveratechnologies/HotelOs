import Hotel from "#/modules/hotels/models/Hotel.js";
import ChannelMessage from "./models/ChannelMessage.js";
import { emitToHotel } from "#/shared/services/socket.service.js";
import { SOCKET_EVENTS } from "#/config/socket-events.js";
import logger from "#/utils/logger.js";

// Inbound Message Webhook from Aiosell: Aiosell calls POST /channel-manager/messages
// whenever an OTA guest/property message arrives (Expedia, Airbnb, Booking.com).
// De-duplicate on message_id; thread on conversation_id. The field names here
// mirror the Aiosell docs exactly (snake_case on the wire).

export const handleMessageWebhook = async (req, res) => {
  try {
    const payload = req.body || {};
    const messageId = payload.message_id;

    if (!messageId || !payload.conversation_id || !payload.channel) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: message_id, conversation_id, channel",
      });
    }

    // Idempotency: Aiosell can deliver the same message more than once.
    const existing = await ChannelMessage.findOne({ messageId }).lean();
    if (existing) {
      return res
        .status(200)
        .json({ success: true, message: "received", duplicate: true });
    }

    const hotelCode = payload.hotel_id;
    const hotel = hotelCode
      ? await Hotel.findOne({ aiosellHotelCode: hotelCode })
          .select("_id")
          .lean()
      : null;

    const doc = await ChannelMessage.create({
      hotelId: hotel?._id || null,
      hotelCode: hotelCode || null,
      channel: payload.channel,
      bookingId: payload.booking_id || null,
      conversationId: payload.conversation_id,
      messageId,
      guestDetails: {
        name: payload.guest_details?.name || null,
        phone: payload.guest_details?.phone || null,
        email: payload.guest_details?.email || null,
      },
      attachments: Array.isArray(payload.attachments)
        ? payload.attachments
        : [],
      messageType: payload.message_type || null,
      timeSent: payload.time_sent ? new Date(payload.time_sent) : null,
      content: payload.content || "",
      senderId: payload.sender_id || null,
      senderType: payload.sender_type || null,
      raw: payload,
    });

    if (hotel?._id) {
      emitToHotel(hotel._id, SOCKET_EVENTS.CHANNEL_MESSAGE, {
        type: "channel-message",
        id: doc._id,
        conversationId: doc.conversationId,
        channel: doc.channel,
      });
    }

    return res.status(200).json({ success: true, message: "received" });
  } catch (error) {
    // Unique-key race: two simultaneous deliveries of the same message.
    if (error?.code === 11000) {
      return res
        .status(200)
        .json({ success: true, message: "received", duplicate: true });
    }
    logger.error(error, "Channel message webhook error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to process message" });
  }
};
