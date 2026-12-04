import crypto from "crypto";

import User from "#/modules/users/models/User.js";
import Room from "#/modules/rooms/models/Room.js";
import Booking from "#/modules/bookings/models/Booking.js";
import { ACTIVE_STAY_STATUSES } from "#/modules/bookings/constants.js";

import { generateTemporaryPassword } from "#/shared/utils/generateCredentials.js";

import { sendGuestCredentialsEmail } from "#/shared/services/email.service.js";

import {
  generateUploadUrl,
  generateDownloadUrl,
  deleteObjects,
} from "#/config/r2.js";

// import {
//   MAX_FILES,
//   validateDocument,
// } from "#/shared/middleware/upload.middleware.js";

import { guestProfileDTO } from "../dto/guest.dto.js";

import Hotel from "#/modules/hotels/models/Hotel.js";
import { getIo } from "#/config/socket.js";
import logger from "#/utils/logger.js";

// =====================================================
// HELPERS
// =====================================================

// Documents are canonical metadata for R2 objects the client already uploaded:
// { idType, idNumber, frontImage, backImage, uploadedAt }.
const resolveDocumentUrl = async (key) => {
  if (!key) return null;
  if (/^(data:|https?:\/\/)/i.test(key)) return key;
  return generateDownloadUrl(key);
};

async function toDocumentDTO(doc) {
  const frontKey = String(doc.frontImage || "");
  const backKey = String(doc.backImage || "");

  return {
    id: doc._id,
    idType: doc.idType || null,
    idNumber: doc.idNumber || "",
    frontImage: frontKey || null,
    backImage: backKey || null,
    frontUrl: await resolveDocumentUrl(frontKey),
    backUrl: await resolveDocumentUrl(backKey),
    uploadedAt: doc.uploadedAt || null,
  };
}

function documentKeys(doc) {
  return [doc.frontImage, doc.backImage].filter(Boolean);
}

// Best-effort removal of R2 objects referenced by their keys
async function removeFilesQuietly(keys) {
  await deleteObjects(keys);
}

// Build a hotel-partitioned, collision-safe R2 object key for a document.
function buildDocumentKey(hotelId, originalname) {
  const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const ext = (originalname.match(/\.[^.]*$/) || [""])[0].toLowerCase();

  return `guests/${hotelId}/${unique}${ext}`;
}

async function sendCredentialsQuietly({
  email,
  name,
  username,
  temporaryPassword,
  hotelName,
}) {
  try {
    await sendGuestCredentialsEmail({
      email,
      name,
      username,
      password: temporaryPassword,
      hotelName,
    });

    return true;
  } catch (error) {
    logger.error(error, "Guest credentials email failed");

    return false;
  }
}

// =====================================================
// GENERATE PRESIGNED UPLOAD URLS (direct-to-R2)
// =====================================================

export const getDocumentUploadUrls = async (req, res) => {
  try {
    const { files } = req.validated.body;

    // Files are stored per hotel: guests/<hotelId>/...
    const hotelId = req.user.hotelId;

    const uploads = await Promise.all(
      files.map(async (file) => {
        const key = buildDocumentKey(hotelId, file.filename);

        const uploadUrl = await generateUploadUrl(key, {
          contentType: file.mimeType,
        });
        const downloadUrl = await generateDownloadUrl(key);

        return {
          key,
          uploadUrl,
          downloadUrl,
          filename: file.filename,
          docType: file.docType || null,
          mimeType: file.mimeType,
          size: file.size,
        };
      }),
    );

    return res.status(200).json({
      success: true,
      message: "Document upload URLs generated successfully",
      data: uploads,
    });
  } catch (error) {
    logger.error(error, "Generate Upload URLs Error");

    return res.status(500).json({
      success: false,
      message: "Failed to generate document upload URLs",
    });
  }
};

// =====================================================
// UPDATE GUEST PROFILE (identity)
// =====================================================

export const updateGuest = async (req, res) => {
  let uploadedPaths = [];

  try {
    const { id } = req.validated.params;
    const {
      name,
      email,
      phone,
      address,
      idType,
      idNumber,
      nationality,
      documents,
    } = req.validated.body;

    const guest = await User.findOne({
      _id: id,
      hotelId: req.user.hotelId,
      role: "GUEST",
    });

    if (!guest) {
      uploadedPaths = (documents || []).flatMap(documentKeys);

      await removeFilesQuietly(uploadedPaths);

      return res.status(404).json({
        success: false,
        message: "Guest not found",
      });
    }

    if (name !== undefined) guest.name = name;
    if (phone !== undefined) guest.phone = phone;
    if (address !== undefined) guest.address = address;
    if (idType !== undefined) guest.idType = idType;
    if (idNumber !== undefined) guest.idNumber = idNumber;
    if (nationality !== undefined) guest.nationality = nationality;

    // Email change must not clash with a non-guest account (guests may share
    // an email across separate stays)
    if (email !== undefined && email.trim().toLowerCase() !== guest.email) {
      const clash = await User.findOne({
        email: email.trim().toLowerCase(),
        role: { $ne: "GUEST" },
      });

      if (clash && String(clash._id) !== String(guest._id)) {
        uploadedPaths = (documents || []).flatMap(documentKeys);

        await removeFilesQuietly(uploadedPaths);

        return res.status(409).json({
          success: false,
          message: "Another account already uses this email",
        });
      }

      guest.email = email.trim().toLowerCase();
    }

    // Optional new documents (JSON edit)
    const newDocuments = documents || [];

    uploadedPaths = newDocuments.flatMap(documentKeys);

    if (newDocuments.length > 0) {
      guest.documents.push(...newDocuments);
    }

    await guest.save();

    // Keep the active room display name in sync
    if (name?.trim()) {
      const activeBooking = await Booking.findOne({
        guestId: guest._id,
        status: { $in: ACTIVE_STAY_STATUSES },
      });

      if (activeBooking) {
        await Room.updateOne(
          { _id: activeBooking.roomId },
          { currentGuest: guest.name },
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Guest updated successfully",
      data: guest.toObject(),
    });
  } catch (error) {
    logger.error(error, "Update Guest Error");

    await removeFilesQuietly(uploadedPaths);

    return res.status(500).json({
      success: false,
      message: "Failed to update guest",
    });
  }
};

// =====================================================
// UPDATE GUEST CREDENTIALS
// =====================================================

export const updateGuestCredentials = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const { action, password, reveal } = req.validated.body;

    const guest = await User.findOne({
      _id: id,
      hotelId: req.user.hotelId,
      role: "GUEST",
    });

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: "Guest not found",
      });
    }

    const regenerate = action === "regenerate";

    const newPassword = regenerate ? generateTemporaryPassword() : password;

    guest.password = newPassword;

    await guest.save();

    const hotel = await Hotel.findById(req.user.hotelId).select("name");

    let emailSent = false;

    if (regenerate) {
      emailSent = await sendCredentialsQuietly({
        email: guest.email,
        name: guest.name,
        username: guest.username,
        temporaryPassword: newPassword,
        hotelName: hotel?.name || "",
      });
    }

    logger.info({ guestId: guest._id }, "Guest credentials updated");

    return res.status(200).json({
      success: true,
      message: regenerate
        ? "New credentials generated and emailed to the guest"
        : "Password updated successfully",
      data: {
        username: guest.username,
        ...(regenerate || reveal === true
          ? { temporaryPassword: newPassword, emailSent }
          : {}),
      },
    });
  } catch (error) {
    logger.error(error, "Update Guest Credentials Error");

    return res.status(500).json({
      success: false,
      message: "Failed to update guest credentials",
    });
  }
};

// =====================================================
// DELETE GUEST DOCUMENT
// =====================================================

export const deleteGuestDocument = async (req, res) => {
  try {
    const { guestId, docId } = req.validated.params;

    const guest = await User.findOne({
      _id: guestId,
      hotelId: req.user.hotelId,
      role: "GUEST",
    });

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: "Guest not found",
      });
    }

    const document = guest.documents.id(docId);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    guest.documents.pull(document._id);

    await guest.save();

    await removeFilesQuietly(documentKeys(document));

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
      data: { id: guest._id, documents: guest.documents },
    });
  } catch (error) {
    logger.error(error, "Delete Guest Document Error");

    return res.status(500).json({
      success: false,
      message: "Failed to delete document",
    });
  }
};

// =====================================================
// GUEST SELF-SERVICE (role GUEST)
// =====================================================

export const getMyProfile = async (req, res) => {
  try {
    const user = req.user;
    let booking = req.currentBooking || null;
    let room = null;
    let hotel = null;

    if (!booking) {
      booking = await Booking.findOne({ guestId: user._id }).sort({
        createdAt: -1,
      });
    }

    if (booking?.roomId) {
      room = await Room.findById(booking.roomId);
    }
    hotel = await Hotel.findById(user.hotelId).select(
      "name wifiNetworkName wifiPassword",
    );

    return res.status(200).json({
      success: true,
      data: {
        ...guestProfileDTO(user, booking, room),
        hotelName: hotel?.name || null,
        wifi: hotel
          ? { networkName: hotel.wifiNetworkName, password: hotel.wifiPassword }
          : null,
      },
    });
  } catch (error) {
    logger.error(error, "Get guest profile error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch guest profile" });
  }
};

export const updateDND = async (req, res) => {
  try {
    const { enabled } = req.validated.body;

    const booking = req.currentBooking;

    if (!booking || booking.status !== "checked-in") {
      return res.status(403).json({
        success: false,
        message:
          "Do Not Disturb control is only available during an active checked-in stay",
      });
    }

    booking.dndEnabled = enabled;
    await booking.save();

    // Broadcast DND update to guest socket and room socket for real-time mobile/kiosk sync
    try {
      const io = getIo();
      io.to(`guest:${req.user._id}`).emit("dnd:updated", {
        dndEnabled: booking.dndEnabled,
      });
      if (booking.roomId) {
        io.to(`room:${booking.roomId}`).emit("dnd:updated", {
          dndEnabled: booking.dndEnabled,
        });
      }
    } catch {
      // Socket might not be available in test/standalone environments
    }

    return res
      .status(200)
      .json({ success: true, data: { dndEnabled: booking.dndEnabled } });
  } catch (error) {
    logger.error(error, "Update DND error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to update Do Not Disturb" });
  }
};

// =====================================================
// LIST GUESTS (directory & profiles)
// =====================================================

// =====================================================
// GUEST SEARCH — lightweight lookup for reservation "Existing Guest"
// =====================================================

export const searchGuests = async (req, res) => {
  try {
    const { q: search } = req.validated.query;

    const filter = { hotelId: req.user.hotelId, role: "GUEST" };
    if (search?.trim()) {
      const rx = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );
      filter.$or = [{ name: rx }, { phone: rx }, { email: rx }];
    }

    const guests = await User.find(filter)
      .select(
        "name email phone address idType idNumber nationality dateOfBirth createdAt",
      )
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();

    const guestIds = guests.map((g) => g._id);

    // Fetch previous bookings for these guests to aggregate metrics
    const pastBookings = await Booking.find({
      hotelId: req.user.hotelId,
      guestId: { $in: guestIds },
    })
      .populate("roomId", "roomNumber type")
      .sort({ checkIn: -1 })
      .lean();

    const bookingsByGuest = new Map();
    for (const b of pastBookings) {
      const gid = String(b.guestId);
      if (!bookingsByGuest.has(gid)) bookingsByGuest.set(gid, []);
      bookingsByGuest.get(gid).push(b);
    }

    return res.status(200).json({
      success: true,
      message: "Guests fetched",
      data: guests.map((g) => {
        const stays = bookingsByGuest.get(String(g._id)) || [];
        const totalStays = stays.length;
        const totalNights = stays.reduce((sum, b) => {
          const n =
            Math.max(
              1,
              Math.round(
                (new Date(b.checkOut) - new Date(b.checkIn)) / 86400000,
              ),
            ) || 1;
          return sum + n;
        }, 0);
        const totalSpend = stays.reduce(
          (sum, b) => sum + (b.pricing?.grandTotal || 0),
          0,
        );
        const lastBooking = stays[0];

        const tier =
          totalStays >= 5 ? "Gold" : totalStays >= 2 ? "Silver" : "Standard";

        const stayHistory = stays.slice(0, 5).map((b) => ({
          dates: `${new Date(b.checkIn).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} – ${new Date(b.checkOut).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`,
          room: b.roomId?.roomNumber
            ? `Room ${b.roomId.roomNumber} (${b.roomId.type})`
            : b.roomTypeCode?.toUpperCase() || "Standard",
          nights:
            Math.max(
              1,
              Math.round(
                (new Date(b.checkOut) - new Date(b.checkIn)) / 86400000,
              ),
            ) || 1,
          amount: b.pricing?.grandTotal || 0,
          status: b.status === "checked-out" ? "Completed" : b.status,
        }));

        return {
          id: g._id,
          name: g.name,
          email: g.email || "",
          phone: g.phone || "",
          address: g.address || "",
          idType: g.idType || "Aadhaar",
          idNumber: g.idNumber || "",
          nationality: g.nationality || "Indian",
          dob: g.dateOfBirth
            ? new Date(g.dateOfBirth).toISOString().slice(0, 10)
            : "",
          tier,
          repeatGuest: totalStays > 0,
          totalStays,
          totalNights,
          totalSpend,
          lastStay: lastBooking
            ? new Date(lastBooking.checkIn).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : null,
          preferredRoomType: lastBooking?.roomTypeCode || null,
          favoriteRooms: [
            ...new Set(
              stays
                .filter((b) => b.roomId?.roomNumber)
                .map((b) => `Room ${b.roomId.roomNumber}`),
            ),
          ].slice(0, 3),
          preferences: ["Non-Smoking", "High Floor", "Extra Pillow"],
          notes: lastBooking?.specialRequests || "Returning HotelOS Guest",
          stayHistory,
        };
      }),
    });
  } catch (error) {
    logger.error(error, "Guest Search Error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to search guests" });
  }
};

export const getGuests = async (req, res) => {
  try {
    const { search, status } = req.validated.query;
    const userFilter = {
      hotelId: req.user.hotelId,
      role: "GUEST",
    };

    if (search?.trim()) {
      const regex = new RegExp(search.trim(), "i");
      userFilter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { idNumber: regex },
        { address: regex },
      ];
    }

    if (status === "active") {
      userFilter.isActive = { $ne: false };
    } else if (status === "inactive") {
      userFilter.isActive = false;
    }

    const guests = await User.find(userFilter).sort({ createdAt: -1 });
    const guestIds = guests.map((g) => g._id);

    const bookings = await Booking.find({
      hotelId: req.user.hotelId,
      guestId: { $in: guestIds },
    })
      .populate("roomId", "roomNumber type rate floor")
      .sort({ createdAt: -1 });

    const bookingMap = new Map();
    for (const b of bookings) {
      const gid = String(b.guestId);
      if (!bookingMap.has(gid)) {
        bookingMap.set(gid, []);
      }
      bookingMap.get(gid).push(b);
    }

    const data = await Promise.all(
      guests.map(async (guest) => {
        const guestBookings = bookingMap.get(String(guest._id)) || [];

        const stays = guestBookings.map((b) => {
          const roomObj = b.roomId?.roomNumber != null ? b.roomId : null;
          const nights =
            Math.max(
              1,
              Math.round(
                (new Date(b.checkOut) - new Date(b.checkIn)) / 86400000,
              ),
            ) || 1;
          return {
            id: b._id,
            _id: b._id,
            reservationNo: b.reservationNo || "Pending",
            status: b.status,
            roomId: roomObj?._id || b.roomId || null,
            roomNumber: roomObj?.roomNumber ? String(roomObj.roomNumber) : null,
            roomType:
              roomObj?.type || b.roomTypeCode?.toUpperCase() || "Standard",
            floor: roomObj?.floor || 1,
            checkIn: b.checkIn
              ? new Date(b.checkIn).toISOString().slice(0, 10)
              : null,
            checkOut: b.checkOut
              ? new Date(b.checkOut).toISOString().slice(0, 10)
              : null,
            nights,
            totalAmount:
              b.pricing?.grandTotal ||
              (b.pricing?.nightlyRate || 2499) * nights,
            nightlyRate: b.pricing?.nightlyRate || 0,
            taxes: b.pricing?.taxAmount || 0,
            paymentStatus: b.paymentStatus || "unpaid",
            source: b.source || "DIRECT",
            mealPlan: b.mealPlan || "Room Only",
            specialRequests: b.specialRequests || null,
            createdAt: b.createdAt,
          };
        });

        const activeBooking =
          guestBookings.find((b) => b.status === "checked-in") ||
          guestBookings.find(
            (b) => b.status === "reserved" || b.status === "confirmed",
          ) ||
          guestBookings[0] ||
          null;

        const docs = await Promise.all(
          (guest.documents || []).map(toDocumentDTO),
        );

        const roomObj =
          activeBooking?.roomId?.roomNumber != null
            ? {
                id: activeBooking.roomId._id,
                roomNumber: activeBooking.roomId.roomNumber,
                type: activeBooking.roomId.type,
                rate: activeBooking.roomId.rate,
                floor: activeBooking.roomId.floor,
              }
            : null;

        return {
          id: guest._id,
          _id: guest._id,
          name: guest.name,
          username: guest.username,
          email: guest.email || "",
          phone: guest.phone || "",
          address: guest.address || "",
          idType: guest.idType || "Aadhaar",
          idNumber: guest.idNumber || "",
          nationality: guest.nationality || null,
          isActive: guest.isActive !== false,
          createdAt: guest.createdAt,
          documents: docs,
          totalStays: guestBookings.length,
          stays,
          currentStay: activeBooking
            ? {
                id: activeBooking._id,
                reservationNo: activeBooking.reservationNo,
                status: activeBooking.status,
                roomId: activeBooking.roomId?._id || activeBooking.roomId,
                roomNumber: roomObj?.roomNumber || "",
                room: roomObj,
                checkIn: activeBooking.checkIn,
                checkOut: activeBooking.checkOut,
                nights: activeBooking.nights,
                channel: activeBooking.channel,
              }
            : null,
          status: activeBooking ? activeBooking.status : "registered",
          room: roomObj ? String(roomObj.roomNumber) : "",
          roomId: roomObj ? roomObj.id : null,
          checkIn: activeBooking?.checkIn || null,
          checkOut: activeBooking?.checkOut || null,
          nights: activeBooking?.nights ?? null,
        };
      }),
    );

    return res.status(200).json({
      success: true,
      message: "Guests fetched successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Get Guests Error");
    return res.status(500).json({
      success: false,
      message: "Failed to fetch guests",
    });
  }
};

// =====================================================
// GET GUEST BY ID
// =====================================================

export const getGuestById = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const guest = await User.findOne({
      _id: id,
      hotelId: req.user.hotelId,
      role: "GUEST",
    });

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: "Guest not found",
      });
    }

    const bookings = await Booking.find({
      hotelId: req.user.hotelId,
      guestId: guest._id,
    })
      .populate("roomId", "roomNumber type rate floor")
      .sort({ createdAt: -1 });

    const stays = bookings.map((b) => {
      const roomObj = b.roomId?.roomNumber != null ? b.roomId : null;
      const nights =
        Math.max(
          1,
          Math.round((new Date(b.checkOut) - new Date(b.checkIn)) / 86400000),
        ) || 1;
      return {
        id: b._id,
        _id: b._id,
        reservationNo: b.reservationNo || "Pending",
        status: b.status,
        roomId: roomObj?._id || b.roomId || null,
        roomNumber: roomObj?.roomNumber ? String(roomObj.roomNumber) : null,
        roomType: roomObj?.type || b.roomTypeCode?.toUpperCase() || "Standard",
        floor: roomObj?.floor || 1,
        checkIn: b.checkIn
          ? new Date(b.checkIn).toISOString().slice(0, 10)
          : null,
        checkOut: b.checkOut
          ? new Date(b.checkOut).toISOString().slice(0, 10)
          : null,
        nights,
        totalAmount:
          b.pricing?.grandTotal || (b.pricing?.nightlyRate || 2499) * nights,
        nightlyRate: b.pricing?.nightlyRate || 0,
        taxes: b.pricing?.taxAmount || 0,
        paymentStatus: b.paymentStatus || "unpaid",
        source: b.source || "DIRECT",
        mealPlan: b.mealPlan || "Room Only",
        specialRequests: b.specialRequests || null,
        createdAt: b.createdAt,
      };
    });

    const docs = await Promise.all((guest.documents || []).map(toDocumentDTO));

    const activeBooking =
      stays.find((b) => b.status === "checked-in") ||
      stays.find((b) => b.status === "reserved" || b.status === "confirmed") ||
      stays[0] ||
      null;

    return res.status(200).json({
      success: true,
      message: "Guest fetched successfully",
      data: {
        id: guest._id,
        _id: guest._id,
        name: guest.name,
        username: guest.username,
        email: guest.email || "",
        phone: guest.phone || "",
        address: guest.address || "",
        idType: guest.idType || "Aadhaar",
        idNumber: guest.idNumber || "",
        nationality: guest.nationality || null,
        isActive: guest.isActive !== false,
        createdAt: guest.createdAt,
        documents: docs,
        currentStay: activeBooking || null,
        stays,
        totalStays: stays.length,
        status: activeBooking ? activeBooking.status : "registered",
        room: activeBooking?.roomNumber ? String(activeBooking.roomNumber) : "",
        roomId: activeBooking?.roomId || null,
        checkIn: activeBooking?.checkIn || null,
        checkOut: activeBooking?.checkOut || null,
        nights: activeBooking?.nights ?? null,
      },
    });
  } catch (error) {
    logger.error(error, "Get Guest By Id Error");
    return res.status(500).json({
      success: false,
      message: "Failed to fetch guest details",
    });
  }
};

// =====================================================
// SOFT DELETE GUEST
// =====================================================

export const deleteGuest = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const guest = await User.findOne({
      _id: id,
      hotelId: req.user.hotelId,
      role: "GUEST",
    });

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: "Guest not found",
      });
    }

    // Check if guest has an active stay
    const activeStay = await Booking.findOne({
      hotelId: req.user.hotelId,
      guestId: guest._id,
      status: "checked-in",
    });

    if (activeStay) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete guest with an active checked-in stay (Reservation #${activeStay.reservationNo || "active"}). Please check out the guest first.`,
      });
    }

    guest.isActive = false;
    await guest.save();

    return res.status(200).json({
      success: true,
      message: "Guest account soft deleted successfully",
      data: { id: guest._id, isActive: false },
    });
  } catch (error) {
    logger.error(error, "Delete Guest Error");
    return res.status(500).json({
      success: false,
      message: "Failed to delete guest",
    });
  }
};

// =====================================================
// RESTORE SOFT-DELETED GUEST
// =====================================================

export const restoreGuest = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const guest = await User.findOne({
      _id: id,
      hotelId: req.user.hotelId,
      role: "GUEST",
    });

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: "Guest not found",
      });
    }

    guest.isActive = true;
    await guest.save();

    return res.status(200).json({
      success: true,
      message: "Guest account reactivated successfully",
      data: { id: guest._id, isActive: true },
    });
  } catch (error) {
    logger.error(error, "Restore Guest Error");
    return res.status(500).json({
      success: false,
      message: "Failed to restore guest",
    });
  }
};
