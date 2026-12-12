import { redisConnection } from "#/config/redis.js";
import Room from "#/modules/rooms/models/Room.js";
import Hotel from "#/modules/hotels/models/Hotel.js";
import User from "#/modules/users/models/User.js";
import Booking from "#/modules/bookings/models/Booking.js";

import {
  generateUsername,
  generateTemporaryPassword,
} from "#/shared/utils/generateCredentials.js";
import { aiosellSyncInventory } from "#/shared/services/inventory.service.js";
import { emitToHotel } from "#/shared/services/socket.service.js";
import {
  OTA_CHANNELS,
  ACTIVE_STAY_STATUSES,
} from "#/modules/bookings/constants.js";
import { nextReservationNo } from "#/modules/bookings/services/reservationNo.service.js";

import logger from "#/utils/logger.js";

// Inbound OTA webhooks from Aiosell (book / modify / cancel). OTA bookings do
// NOT require guest data (OTAs may not share it), so guestId stays null in that
// case. modify/cancel match bookings via aiosellBookingId.

// Helpers

async function generateGuestUsername(hotelCode) {
  let number = 1;
  let username;

  do {
    username = generateUsername(
      hotelCode,
      "GST",
      String(number).padStart(3, "0"),
    );

    // oxlint-disable-next-line no-await-in-loop -- sequential uniqueness check; each iteration depends on the previous query result
    const existingUser = await User.findOne({ username });

    if (!existingUser) {
      break;
    }

    number++;
  } while (number <= 9999);

  return username;
}

async function findAvailableRoomsForBooking(
  hotelId,
  roomCode,
  checkIn,
  checkOut,
  count = 1,
  excludedBookingId = null,
) {
  const rooms = await Room.find({ hotelId, roomCode }).sort({ roomNumber: 1 });
  if (rooms.length === 0) return [];

  const conflicts = await Booking.find({
    hotelId,
    roomId: { $in: rooms.map((room) => room._id) },
    status: { $in: ACTIVE_STAY_STATUSES },
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
    ...(excludedBookingId ? { _id: { $ne: excludedBookingId } } : {}),
  }).distinct("roomId");

  const occupiedRoomIds = new Set(conflicts.map(String));
  return rooms
    .filter((room) => !occupiedRoomIds.has(String(room._id)))
    .slice(0, count);
}

async function resolveOrCreateOtaGuest(hotel, guest, bookingId) {
  if (!guest?.firstName && !guest?.lastName && !guest?.email && !guest?.phone) {
    return null;
  }

  const name =
    [guest.firstName, guest.lastName].filter(Boolean).join(" ") || "OTA Guest";
  const normalizedEmail = guest.email ? guest.email.trim().toLowerCase() : null;
  const address = [
    guest.address?.line1,
    guest.address?.city,
    guest.address?.state,
    guest.address?.country,
    guest.address?.zipCode,
  ]
    .filter(Boolean)
    .join(", ");

  if (normalizedEmail) {
    const existing = await User.findOne({
      hotelId: hotel._id,
      email: normalizedEmail,
      role: "GUEST",
      isDeleted: { $ne: true },
    });
    if (existing) {
      existing.name = name || existing.name;
      if (guest.phone) existing.phone = guest.phone;
      if (address) existing.address = address;
      await existing.save();
      return existing;
    }
  }

  return User.create({
    name,
    username: await generateGuestUsername(hotel.hotelCode),
    email: normalizedEmail || `${bookingId}@ota.placeholder`.toLowerCase(),
    password: generateTemporaryPassword(),
    role: "GUEST",
    hotelId: hotel._id,
    phone: guest.phone || "",
    address,
    isActive: true,
    mustChangePassword: false,
  });
}

function parseReservationDates(checkin, checkout) {
  const checkIn = new Date(checkin);
  const checkOut = new Date(checkout);

  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    return null;
  }

  // Day-granular stay dates (see booking.controller parseDate).
  checkIn.setHours(0, 0, 0, 0);
  checkOut.setHours(0, 0, 0, 0);

  if (checkOut <= checkIn) {
    return null;
  }

  return { checkIn, checkOut };
}

// Normalizes an inbound OTA channel label to the otaInfo.channel enum.
function mapOtaChannel(channel) {
  const normalized = String(channel || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  const known = {
    BOOKING_COM: ["BOOKING_COM", "BOOKING", "BOOKINGCOM"],
    AIRBNB: ["AIRBNB"],
    AGODA: ["AGODA"],
    EXPEDIA: ["EXPEDIA"],
    GOIBIBO: ["GOIBIBO"],
    MAKEMYTRIP: ["MAKEMYTRIP", "MMT"],
  };

  for (const [key, aliases] of Object.entries(known)) {
    if (aliases.includes(normalized)) return key;
  }

  return OTA_CHANNELS.includes(normalized) ? normalized : "OTHER";
}

async function claimRoom(roomId, { guestName, checkIn, checkOut, reserved }) {
  await Room.findByIdAndUpdate(roomId, {
    status: reserved ? "reserved" : "occupied",
    currentGuest: guestName,
    checkIn: checkIn || null,
    checkOut: checkOut || null,
  });
}

async function freeRoom(roomId) {
  await Room.findByIdAndUpdate(roomId, {
    status: "cleaning",
    currentGuest: null,
    checkIn: null,
    checkOut: null,
  });
}

function emitQuietly(hotelId, event, payload) {
  try {
    emitToHotel(hotelId, event, payload);
  } catch (error) {
    logger.error(error, `Socket emit failed for ${event}`);
  }
}

// =====================================================
// HANDLE OTA BOOKING
// =====================================================

async function handleBooking(payload) {
  const {
    hotelCode,
    bookingId,
    channel,
    checkin,
    checkout,
    guest,
    rooms,
    amount,
    specialRequests,
    bookedOn,
  } = payload;

  const hotel = await Hotel.findOne({ aiosellHotelCode: hotelCode });
  if (!hotel) {
    logger.error({ hotelCode }, "Hotel not found for Aiosell booking");
    return { success: false, message: "Hotel not found" };
  }

  // Aiosell may retry a delivery after a network timeout. Treat a repeated
  // booking ID for the same hotel as a successful no-op so retries cannot
  // create duplicate reservations or consume inventory twice.
  const existingDelivery = await Booking.findOne({
    hotelId: hotel._id,
    aiosellBookingId: bookingId,
  });
  if (existingDelivery) {
    return { success: true, message: "Reservation Updated Successfully" };
  }

  if (!Array.isArray(rooms) || rooms.length === 0) {
    return {
      success: false,
      message: "At least one room entry is required",
    };
  }

  const reservationDates = parseReservationDates(checkin, checkout);
  if (!reservationDates) {
    return {
      success: false,
      message: "A valid check-in/check-out date range is required",
    };
  }

  const assignedRooms = [];
  const requestedByType = new Map();
  for (const r of rooms) {
    const code = String(r.roomCode || "")
      .trim()
      .toLowerCase();
    requestedByType.set(code, (requestedByType.get(code) || 0) + 1);
  }
  const availablePoolByType = new Map();
  for (const [code, count] of requestedByType.entries()) {
    const found = await findAvailableRoomsForBooking(
      hotel._id,
      code,
      reservationDates.checkIn,
      reservationDates.checkOut,
      count,
    );
    if (found.length < count) {
      logger.error(
        { hotelCode, roomCode: code },
        "Insufficient rooms available for Aiosell booking",
      );
      return { success: false, message: "Room type not found or unavailable" };
    }
    availablePoolByType.set(code, found);
  }
  for (const r of rooms) {
    const code = String(r.roomCode || "")
      .trim()
      .toLowerCase();
    const pool = availablePoolByType.get(code);
    assignedRooms.push({ roomData: r, room: pool.shift() });
  }

  const primaryRoom = assignedRooms[0].room;
  const primaryRoomData = assignedRooms[0].roomData;
  const guestUser = await resolveOrCreateOtaGuest(hotel, guest, bookingId);
  const displayGuestName =
    guestUser?.name || primaryRoomData.guestName || "OTA Guest";

  const grossAmount =
    amount?.amountAfterTax ??
    (amount?.amountBeforeTax || 0) + (amount?.tax || 0);
  const commissionAmount = amount?.commission || 0;
  const otaPaymentStatus = payload.pah ? "pay-at-hotel" : "prepaid-by-ota";

  const roomAllocations = assignedRooms.map(({ roomData: r, room }, idx) => ({
    allocationId: `${bookingId}-${idx + 1}`,
    roomTypeCode: String(r.roomCode || "").toLowerCase(),
    roomId: room._id,
    roomNumber: room.roomNumber,
    nightlyRate:
      Array.isArray(r.prices) && r.prices.length
        ? Number(r.prices[0].sellRate || 0)
        : 0,
    adults: r.occupancy?.adults ?? 1,
    children: r.occupancy?.children ?? 0,
  }));

  const booking = await Booking.create({
    reservationNo: await nextReservationNo(hotel._id),
    source: "OTA",
    guestId: guestUser?._id || null,
    hotelId: hotel._id,
    roomId: primaryRoom._id,
    roomTypeCode: String(primaryRoomData.roomCode || "").toLowerCase() || null,
    roomAllocations,
    checkIn: reservationDates.checkIn,
    checkOut: reservationDates.checkOut,
    status: "confirmed",
    channel: channel || "OTA",
    aiosellBookingId: bookingId,
    bookedOn: bookedOn ? new Date(bookedOn) : new Date(),
    totalAmountBeforeTax: amount?.amountBeforeTax || 0,
    tax: amount?.tax || 0,
    commission: commissionAmount,
    currency: amount?.currency || "INR",
    specialRequests: specialRequests || null,
    paymentStatus: payload.pah ? "unpaid" : "paid",
    otaInfo: {
      channel: mapOtaChannel(channel),
      otaBookingId: bookingId,
      confirmationCode:
        payload.cmBookingId || payload.confirmationCode || bookingId,
      otaRatePlanName: primaryRoomData.rateplanCode || null,
      otaRoomName: primaryRoomData.roomName || null,
      commissionPercent: amount?.commissionPercent || 0,
      commissionAmount,
      netAmount: grossAmount - commissionAmount,
      paymentStatus: otaPaymentStatus,
      cancellationPolicy: payload.cancellationPolicy
        ? {
            freeUntil: payload.cancellationPolicy.freeUntil
              ? new Date(payload.cancellationPolicy.freeUntil)
              : null,
            penalty: payload.cancellationPolicy.penalty || null,
          }
        : undefined,
    },
    pricing: {
      nightlyRate: Math.round(
        (amount?.amountBeforeTax || 0) /
          Math.max(
            1,
            Math.round(
              (reservationDates.checkOut - reservationDates.checkIn) / 86400000,
            ),
          ),
      ),
      rateSource: "override",
      roomCharge: amount?.amountBeforeTax || 0,
      addOns: [],
      addOnsTotal: 0,
      discount: { type: null, value: 0, amount: 0 },
      taxableBase: amount?.amountBeforeTax || 0,
      taxPercent: amount?.amountBeforeTax
        ? Math.round(((amount?.tax || 0) / amount.amountBeforeTax) * 100)
        : 0,
      taxAmount: amount?.tax || 0,
      grandTotal: grossAmount,
      currency: amount?.currency || "INR",
    },
    auditTrail: [
      { by: null, action: "created", to: "confirmed", note: "OTA import" },
    ],
  });

  await Promise.all(
    assignedRooms.map(({ room }) =>
      claimRoom(room._id, {
        guestName: displayGuestName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        reserved: true,
      }),
    ),
  );

  // Best-effort side effect — must never block/break the webhook response.
  try {
    await aiosellSyncInventory(hotel._id);
  } catch (syncError) {
    logger.error(syncError, "Inventory re-sync after OTA booking failed");
  }

  emitQuietly(hotel._id, "booking:created", {
    id: booking._id,
    channel: booking.channel,
    roomNumber: primaryRoom.roomNumber,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guestName: displayGuestName,
  });

  logger.info(
    { bookingId: booking._id, aiosellBookingId: bookingId, channel },
    "OTA booking created",
  );
  return { success: true, message: "Reservation Updated Successfully" };
}

// =====================================================
// HANDLE OTA MODIFICATION
// =====================================================

async function handleModification(payload) {
  const {
    hotelCode,
    bookingId,
    channel,
    checkin,
    checkout,
    rooms,
    amount,
    guest,
    specialRequests,
    pah,
    cmBookingId,
  } = payload;

  const hotel = await Hotel.findOne({ aiosellHotelCode: hotelCode });
  if (!hotel) return { success: false, message: "Hotel not found" };

  const booking = await Booking.findOne({
    hotelId: hotel._id,
    aiosellBookingId: bookingId,
  });

  if (!booking) {
    logger.warn({ bookingId }, "Modification for unknown booking");
    return { success: false, message: "Booking not found" };
  }

  if (!Array.isArray(rooms) || rooms.length === 0) {
    return {
      success: false,
      message: "At least one room entry is required",
    };
  }

  const reservationDates = parseReservationDates(checkin, checkout);
  if (!reservationDates) {
    return {
      success: false,
      message: "A valid check-in/check-out date range is required",
    };
  }

  const assignedRooms = [];
  const requestedByType = new Map();
  for (const r of rooms) {
    const code = String(r.roomCode || "")
      .trim()
      .toLowerCase();
    requestedByType.set(code, (requestedByType.get(code) || 0) + 1);
  }
  const availablePoolByType = new Map();
  for (const [code, count] of requestedByType.entries()) {
    const found = await findAvailableRoomsForBooking(
      hotel._id,
      code,
      reservationDates.checkIn,
      reservationDates.checkOut,
      count,
      booking._id,
    );
    if (found.length < count) {
      return { success: false, message: "Room not available for these dates" };
    }
    availablePoolByType.set(code, found);
  }
  for (const r of rooms) {
    const code = String(r.roomCode || "")
      .trim()
      .toLowerCase();
    assignedRooms.push({
      roomData: r,
      room: availablePoolByType.get(code).shift(),
    });
  }

  const previousRoomIds = new Set(
    [booking.roomId, ...(booking.roomAllocations || []).map((a) => a.roomId)]
      .filter(Boolean)
      .map(String),
  );

  const primaryRoom = assignedRooms[0].room;
  const primaryRoomData = assignedRooms[0].roomData;
  const guestUser = await resolveOrCreateOtaGuest(hotel, guest, bookingId);
  if (guestUser) {
    booking.guestId = guestUser._id;
  }

  booking.checkIn = reservationDates.checkIn;
  booking.checkOut = reservationDates.checkOut;
  booking.roomId = primaryRoom._id;
  booking.roomTypeCode =
    String(primaryRoomData.roomCode || "").toLowerCase() ||
    booking.roomTypeCode;
  booking.roomAllocations = assignedRooms.map(({ roomData: r, room }, idx) => ({
    allocationId: `${bookingId}-${idx + 1}`,
    roomTypeCode: String(r.roomCode || "").toLowerCase(),
    roomId: room._id,
    roomNumber: room.roomNumber,
    nightlyRate:
      Array.isArray(r.prices) && r.prices.length
        ? Number(r.prices[0].sellRate || 0)
        : 0,
    adults: r.occupancy?.adults ?? 1,
    children: r.occupancy?.children ?? 0,
  }));
  booking.specialRequests = specialRequests ?? null;
  if (channel) booking.channel = channel;
  if (pah !== undefined) {
    booking.paymentStatus = pah ? "unpaid" : "paid";
    if (booking.otaInfo) {
      booking.otaInfo.paymentStatus = pah ? "pay-at-hotel" : "prepaid-by-ota";
    }
  }
  if (booking.otaInfo) {
    if (channel) booking.otaInfo.channel = mapOtaChannel(channel);
    if (cmBookingId) booking.otaInfo.confirmationCode = cmBookingId;
    if (primaryRoomData.rateplanCode) {
      booking.otaInfo.otaRatePlanName = primaryRoomData.rateplanCode;
    }
  }

  if (amount) {
    booking.totalAmountBeforeTax = amount.amountBeforeTax ?? 0;
    booking.tax = amount.tax ?? 0;
    booking.commission = amount.commission ?? 0;
    booking.currency = amount.currency || booking.currency;

    const gross =
      amount.amountAfterTax ?? booking.totalAmountBeforeTax + booking.tax;
    if (booking.otaInfo) {
      booking.otaInfo.commissionAmount = booking.commission;
      booking.otaInfo.netAmount = gross - booking.commission;
      booking.otaInfo.commissionPercent = amount.commissionPercent ?? 0;
    }
    if (booking.pricing) {
      booking.pricing.taxableBase = booking.totalAmountBeforeTax;
      booking.pricing.taxAmount = booking.tax;
      booking.pricing.roomCharge = booking.totalAmountBeforeTax;
      booking.pricing.grandTotal = gross;
    }
  }

  booking.auditTrail.push({
    by: null,
    action: "ota-modified",
    note: "OTA modification webhook (full state replace)",
  });

  await booking.save();

  const resolvedGuest =
    guestUser ||
    (booking.guestId ? await User.findById(booking.guestId) : null);
  const displayGuestName =
    resolvedGuest?.name || primaryRoomData.guestName || "OTA Guest";

  const newRoomIds = new Set(assignedRooms.map(({ room }) => String(room._id)));
  await Promise.all(
    assignedRooms.map(({ room }) =>
      claimRoom(room._id, {
        guestName: displayGuestName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        reserved: booking.status !== "checked-in",
      }),
    ),
  );

  for (const prevId of previousRoomIds) {
    if (!newRoomIds.has(prevId)) {
      const stillHeld = await Booking.exists({
        roomId: prevId,
        hotelId: hotel._id,
        status: { $in: ACTIVE_STAY_STATUSES },
        _id: { $ne: booking._id },
      });
      if (!stillHeld) await freeRoom(prevId);
    }
  }

  try {
    await aiosellSyncInventory(hotel._id);
  } catch (syncError) {
    logger.error(syncError, "Inventory re-sync after OTA modification failed");
  }

  emitQuietly(hotel._id, "booking:updated", {
    id: booking._id,
    channel: booking.channel,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
  });

  logger.info(
    { bookingId: booking._id, aiosellBookingId: bookingId },
    "OTA booking modified",
  );
  return { success: true, message: "Reservation Updated Successfully" };
}

// =====================================================
// HANDLE OTA CANCELLATION
// =====================================================

async function handleCancellation(payload) {
  const { hotelCode, bookingId } = payload;

  const hotel = await Hotel.findOne({ aiosellHotelCode: hotelCode });
  if (!hotel) return { success: false, message: "Hotel not found" };

  const booking = await Booking.findOne({
    hotelId: hotel._id,
    aiosellBookingId: bookingId,
  });

  if (!booking) {
    logger.warn({ bookingId }, "Cancellation for unknown booking");
    return { success: false, message: "Booking not found" };
  }

  const previousStatus = booking.status;
  booking.status = "cancelled";
  booking.auditTrail.push({
    by: null,
    action: "status-changed",
    from: previousStatus,
    to: "cancelled",
    note: "OTA cancellation webhook",
  });
  await booking.save();

  if (booking.roomId) {
    const stillHeld = await Booking.exists({
      roomId: booking.roomId,
      hotelId: hotel._id,
      status: { $in: ACTIVE_STAY_STATUSES },
      _id: { $ne: booking._id },
    });

    if (!stillHeld) {
      await freeRoom(booking.roomId);
    }
  }

  try {
    await aiosellSyncInventory(hotel._id);
  } catch (syncError) {
    logger.error(syncError, "Inventory re-sync after OTA cancellation failed");
  }

  emitQuietly(hotel._id, "booking:cancelled", {
    id: booking._id,
    channel: booking.channel,
    aiosellBookingId: bookingId,
  });

  logger.info(
    { bookingId: booking._id, aiosellBookingId: bookingId },
    "OTA booking cancelled",
  );
  return { success: true, message: "Reservation Updated Successfully" };
}

// =====================================================
// MAIN WEBHOOK HANDLER
// =====================================================

export const handleWebhook = async (req, res) => {
  try {
    const { action, hotelCode, bookingId } = req.body;

    if (!action || !["book", "modify", "cancel"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: `Invalid action: ${action}`,
      });
    }

    if (!hotelCode || !bookingId) {
      return res.status(400).json({
        success: false,
        message: "hotelCode and bookingId are required",
      });
    }

    let result;

    // Serialize inventory-affecting webhooks per hotel with a short Redis
    // lock. Two concurrent OTA bookings for different ids could otherwise both
    // pass findAvailableRoomsForBooking and claim the same physical room.
    const lockKey = `lock:ota:webhook:${hotelCode}`;
    const lockToken = `${bookingId}:${Date.now()}`;
    const lockAcquired =
      (await redisConnection.set(lockKey, lockToken, "PX", 15000, "NX")) ===
      "OK";
    if (!lockAcquired) {
      return res.status(429).json({
        success: false,
        message:
          "Another reservation is being processed for this hotel. Retry shortly.",
      });
    }

    try {
      switch (action) {
        case "book":
          result = await handleBooking(req.body);
          break;
        case "modify":
          result = await handleModification(req.body);
          break;
        case "cancel":
          result = await handleCancellation(req.body);
          break;
      }
    } finally {
      // Release only our own lock (Lua compare-and-delete).
      await redisConnection
        .eval(
          "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
          1,
          lockKey,
          lockToken,
        )
        .catch(() => {});
    }

    const statusCode = result?.success ? 200 : 400;
    return res
      .status(statusCode)
      .json(result || { success: false, message: "Unhandled action" });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.aiosellBookingId) {
      // A concurrent retry may win the idempotency race after the initial
      // existence check. The unique index makes that outcome a success.
      return res.status(200).json({
        success: true,
        message: "Reservation Updated Successfully",
      });
    }
    logger.error(error, "Channel manager webhook error");
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
