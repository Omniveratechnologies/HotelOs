import ServiceRequest from "../models/ServiceRequest.js";
import Booking from "#/modules/bookings/models/Booking.js";
import { ACTIVE_STAY_STATUSES } from "#/modules/bookings/constants.js";
import Hotel from "#/modules/hotels/models/Hotel.js";
import Room from "#/modules/rooms/models/Room.js";
import User from "#/modules/users/models/User.js";
import {
  serviceRequestDTO,
  staffServiceRequestDTO,
} from "../dto/serviceRequest.dto.js";
import { emitToHotel, emitToGuest } from "#/shared/services/socket.service.js";
import { SOCKET_EVENTS } from "#/config/socket-events.js";
import logger from "#/utils/logger.js";

const VALID_REQUEST_STATUSES = new Set([
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

// Enrich a request with its room number and guest name for staff consumers, then
// broadcast it to the hotel's live room so desk dashboards stay in sync.
// The guest's own channel receives the base DTO so the dashboard updates live.
async function publishRequest(
  hotelId,
  request,
  event = SOCKET_EVENTS.SERVICE_REQUEST_CREATED,
) {
  const [room, guest] = await Promise.all([
    Room.findById(request.roomId).select("roomNumber"),
    User.findById(request.guestId).select("name"),
  ]);

  const data = staffServiceRequestDTO(request, room, guest);

  emitToHotel(hotelId, event, data);
  emitToGuest(request.guestId, event, serviceRequestDTO(request));

  return data;
}

export const createServiceRequest = async (req, res) => {
  try {
    if (req.user.role === "GUEST") {
      if (!req.currentBooking || req.currentBooking.status !== "checked-in") {
        return res.status(403).json({
          success: false,
          message:
            "In-room service requests are only available after completing check-in for an active stay",
        });
      }
    }

    const { type, description, items, details } = req.validated.body;
    if (!type)
      return res
        .status(400)
        .json({ success: false, message: "type is required" });

    const request = await ServiceRequest.create({
      guestId: req.user._id,
      hotelId: req.user.hotelId,
      roomId: req.currentBooking?.roomId ?? null,
      type,
      description,
      items: items || [],
      details: details || {},
      status: "REQUESTED",
      priority: type === "EMERGENCY" ? "high" : "normal",
    });

    await publishRequest(req.user.hotelId, request);

    return res.status(201).json({
      success: true,
      message: "Service request created successfully",
      data: serviceRequestDTO(request),
    });
  } catch (error) {
    logger.error(error, "Create service request error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to create service request" });
  }
};

export const getMyServiceRequests = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({ guestId: req.user._id }).sort({
      createdAt: -1,
    });
    return res
      .status(200)
      .json({ success: true, data: requests.map(serviceRequestDTO) });
  } catch (error) {
    logger.error(error, "Get service requests error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch service requests" });
  }
};

// =====================================================
// STAFF-FACING (hotel-scoped) ENDPOINTS
// =====================================================

export const getHotelRequests = async (req, res) => {
  try {
    const requests = await ServiceRequest.find({
      hotelId: req.user.hotelId,
    }).sort({ createdAt: -1 });

    const roomIds = [
      ...new Set(requests.map((r) => r.roomId && r.roomId.toString())),
    ].filter(Boolean);
    const guestIds = [
      ...new Set(requests.map((r) => r.guestId && r.guestId.toString())),
    ].filter(Boolean);

    const [rooms, guests] = await Promise.all([
      roomIds.length
        ? Room.find({ _id: { $in: roomIds } }).select("roomNumber")
        : [],
      guestIds.length
        ? User.find({ _id: { $in: guestIds } }).select("name")
        : [],
    ]);

    const roomMap = new Map(rooms.map((r) => [r._id.toString(), r]));
    const guestMap = new Map(guests.map((g) => [g._id.toString(), g]));

    // Find any active bookings for requests that don't have a resolved room yet
    const missingRoomGuestIds = [
      ...new Set(
        requests
          .filter((r) => !roomMap.has(r.roomId?.toString()) && r.guestId)
          .map((r) => r.guestId.toString()),
      ),
    ];

    const guestBookingRoomMap = new Map();
    if (missingRoomGuestIds.length) {
      const activeBookings = await Booking.find({
        hotelId: req.user.hotelId,
        guestId: { $in: missingRoomGuestIds },
        roomId: { $ne: null },
      })
        .populate("roomId", "roomNumber")
        .sort({ updatedAt: -1 });

      for (const b of activeBookings) {
        if (
          b.guestId &&
          b.roomId &&
          !guestBookingRoomMap.has(b.guestId.toString())
        ) {
          guestBookingRoomMap.set(b.guestId.toString(), b.roomId);
        }
      }
    }

    const data = requests.map((request) => {
      const directRoom = roomMap.get(request.roomId?.toString());
      const fallbackRoom =
        !directRoom && request.guestId
          ? guestBookingRoomMap.get(request.guestId.toString())
          : null;
      return staffServiceRequestDTO(
        request,
        directRoom || fallbackRoom,
        guestMap.get(request.guestId?.toString()),
      );
    });

    return res.status(200).json({
      success: true,
      message: "Service requests fetched successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Get hotel service requests error");
    return res.status(500).json({
      success: false,
      message: "Failed to fetch service requests",
    });
  }
};

// Receptionist-created request for a room. Resolves the guest from the room's
// active stay so tenant/guest isolation is preserved.
export const createDeskRequest = async (req, res) => {
  try {
    const { roomId, type, description, items, priority } = req.validated.body;

    if (!roomId || !type) {
      return res.status(400).json({
        success: false,
        message: "roomId and type are required",
      });
    }

    const booking = await Booking.findOne({
      roomId,
      hotelId: req.user.hotelId,
      status: { $in: ACTIVE_STAY_STATUSES },
    }).sort({ createdAt: -1 });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "No active stay found for this room",
      });
    }

    const request = await ServiceRequest.create({
      guestId: booking.guestId,
      hotelId: req.user.hotelId,
      roomId: booking.roomId,
      type,
      description,
      items: items || [],
      priority: priority || "normal",
      status: "REQUESTED",
    });

    const data = await publishRequest(req.user.hotelId, request);

    return res.status(201).json({
      success: true,
      message: "Service request created successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Create desk service request error");
    return res.status(500).json({
      success: false,
      message: "Failed to create service request",
    });
  }
};

export const createTableServiceRequest = async (req, res) => {
  try {
    const { hotelId, tableId, type, description } = req.body;
    if (!hotelId || !tableId || !type) {
      return res.status(400).json({
        success: false,
        message: "hotelId, tableId and type are required",
      });
    }

    const request = await ServiceRequest.create({
      hotelId,
      tableId,
      guestId: null,
      type,
      description,
      status: "REQUESTED",
    });

    getIo()
      .to(`hotel:${hotelId}`)
      .emit("request:update", serviceRequestDTO(request));

    return res
      .status(201)
      .json({ success: true, data: serviceRequestDTO(request) });
  } catch (error) {
    logger.error(error, "Create table service request error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to send request" });
  }
};

export const updateHotelRequestStatus = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const { status } = req.validated.body;

    if (!status || !VALID_REQUEST_STATUSES.has(status)) {
      return res.status(400).json({
        success: false,
        message: "A valid status is required",
      });
    }

    const request = await ServiceRequest.findOneAndUpdate(
      { _id: id, hotelId: req.user.hotelId },
      { status },
      { new: true },
    );

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request not found",
      });
    }

    const data = await publishRequest(
      req.user.hotelId,
      request,
      SOCKET_EVENTS.SERVICE_REQUEST_UPDATED,
    );

    return res.status(200).json({
      success: true,
      message: "Service request status updated successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Update hotel service request status error");
    return res.status(500).json({
      success: false,
      message: "Failed to update service request",
    });
  }
};

/**
 * Creates an assistance request originating from a dining table or kiosk.
 */
export const createTableOrderServiceRequest = async (req, res) => {
  try {
    const {
      type,
      description,
      items,
      details,
      hotelId: bodyHotelId,
      tableId: bodyTableId,
    } = req.validated.body;
    if (!type) {
      return res
        .status(400)
        .json({ success: false, message: "Request type is required" });
    }

    const session = req.session;
    const hotelId = session ? session.hotelId : bodyHotelId;
    const tableId =
      session && session.type === "QR_GUEST"
        ? session.tableId
        : bodyTableId || session?.tableId;

    const serviceRequest = await ServiceRequest.create({
      hotelId,
      tableId,
      guestId: null,
      roomId: null,
      type,
      description: description || null,
      items: items || [],
      details: details || {},
      status: "REQUESTED",
      priority: type === "EMERGENCY" ? "high" : "normal",
    });

    const populated = await ServiceRequest.findById(serviceRequest._id)
      .populate("tableId", "tableNumber section")
      .lean();

    try {
      emitToHotel(
        hotelId,
        SOCKET_EVENTS.SERVICE_REQUEST_CREATED,
        serviceRequestDTO(populated),
      );
    } catch {
      // Socket may not be initialized in test environment
    }

    return res.status(201).json({
      success: true,
      message: "Assistance request submitted successfully",
      data: serviceRequestDTO(populated),
    });
  } catch (error) {
    logger.error(error, "Create table order service request error");
    return res.status(500).json({
      success: false,
      message: "Failed to create assistance request",
    });
  }
};

export const getAdminRequests = async (req, res) => {
  try {
    const query = {};
    if (req.validated?.query?.status) query.status = req.validated.query.status;
    if (req.validated?.query?.type) query.type = req.validated.query.type;
    if (req.query?.hotelId) query.hotelId = req.query.hotelId;

    const requests = await ServiceRequest.find(query)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const hotelIds = [
      ...new Set(requests.map((r) => r.hotelId?.toString()).filter(Boolean)),
    ];
    const roomIds = [
      ...new Set(requests.map((r) => r.roomId?.toString()).filter(Boolean)),
    ];
    const guestIds = [
      ...new Set(requests.map((r) => r.guestId?.toString()).filter(Boolean)),
    ];

    const [hotels, rooms, guests] = await Promise.all([
      hotelIds.length
        ? Hotel.find({ _id: { $in: hotelIds } })
            .select("name hotelCode")
            .lean()
        : [],
      roomIds.length
        ? Room.find({ _id: { $in: roomIds } })
            .select("roomNumber")
            .lean()
        : [],
      guestIds.length
        ? User.find({ _id: { $in: guestIds } })
            .select("name email")
            .lean()
        : [],
    ]);

    const hotelMap = new Map(hotels.map((h) => [String(h._id), h]));
    const roomMap = new Map(rooms.map((r) => [String(r._id), r]));
    const guestMap = new Map(guests.map((g) => [String(g._id), g]));

    const data = requests.map((request) => {
      const hotel = hotelMap.get(String(request.hotelId));
      const base = staffServiceRequestDTO(
        request,
        roomMap.get(String(request.roomId)),
        guestMap.get(String(request.guestId)),
      );
      return {
        ...base,
        hotelId: request.hotelId ? String(request.hotelId) : null,
        hotelName: hotel?.name || "Unknown Property",
        hotelCode: hotel?.hotelCode || "",
      };
    });

    return res.status(200).json({
      success: true,
      message: "Platform service requests fetched successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Get admin service requests error");
    return res.status(500).json({
      success: false,
      message: "Failed to fetch platform service requests",
    });
  }
};

export const updateAdminRequestStatus = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const { status } = req.validated.body;

    if (!status || !VALID_REQUEST_STATUSES.has(status)) {
      return res.status(400).json({
        success: false,
        message: "A valid status is required",
      });
    }

    const request = await ServiceRequest.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Service request not found",
      });
    }

    const data = await publishRequest(
      request.hotelId,
      request,
      SOCKET_EVENTS.SERVICE_REQUEST_UPDATED,
    );

    return res.status(200).json({
      success: true,
      message: "Service request status updated successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Update admin service request status error");
    return res.status(500).json({
      success: false,
      message: "Failed to update service request",
    });
  }
};
