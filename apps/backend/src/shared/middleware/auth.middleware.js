import jwt from "jsonwebtoken";
import User from "#/modules/users/models/User.js";
import Booking from "#/modules/bookings/models/Booking.js";
import KioskDevice from "#/modules/kiosks/models/KioskDevice.js";
import { CURRENT_STAY_STATUSES } from "#/modules/bookings/constants.js";
import { env } from "#/config/env.js";

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, env.jwtSecret);

    if (decoded.role === "KIOSK") {
      const kiosk = await KioskDevice.findById(decoded.kioskId);

      if (!kiosk || !kiosk.isActive || kiosk.status === "DISABLED") {
        return res.status(401).json({
          success: false,
          message: "Kiosk terminal is not authorized or has been disabled",
        });
      }

      req.kiosk = kiosk;
      req.user = {
        _id: kiosk._id,
        role: "KIOSK",
        hotelId: kiosk.hotelId,
        deviceId: kiosk.deviceId,
        name: kiosk.name,
      };

      return next();
    }

    const user = await User.findById(decoded.userId).select(
      "+passwordChangedAt",
    );

    if (!user || !user.isActive || user.isDeleted) {
      return res.status(401).json({
        success: false,
        message: "User is not authorized",
      });
    }

    // A JWT issued before the password was changed is no longer valid.
    if (user.passwordChangedAt && typeof decoded.iat === "number") {
      const changedAtSeconds = Math.floor(
        new Date(user.passwordChangedAt).getTime() / 1000,
      );
      if (changedAtSeconds > decoded.iat) {
        return res.status(401).json({
          success: false,
          message:
            "Session expired after a password change. Please sign in again.",
          code: "PASSWORD_CHANGED",
        });
      }
    }

    req.user = user;

    // Multi-property owners use a scoped JWT. The token's hotelId is the
    // active property for this request and must still be in the owner's
    // allow-list; a stale or forged scope is rejected here, centrally.
    if (
      user.role === "SUB_ADMIN" &&
      Array.isArray(user.allowedHotelIds) &&
      user.allowedHotelIds.length > 0
    ) {
      const allowed = new Set(user.allowedHotelIds.map(String));
      const scopedHotelId = decoded.hotelId || String(user.hotelId || "");
      if (!allowed.has(String(scopedHotelId))) {
        return res.status(403).json({
          success: false,
          code: "HOTEL_SCOPE_FORBIDDEN",
          message: "This account is not authorized for the selected property.",
        });
      }
      user.hotelId = scopedHotelId;
      req.activeHotelId = scopedHotelId;
    }

    // Attach the guest's active stay so stay-scoped fields (room, DND) can be
    // resolved from the Booking model instead of denormalized onto User.
    if (user.role === "GUEST") {
      req.currentBooking = await Booking.findOne({
        guestId: user._id,
        status: { $in: CURRENT_STAY_STATUSES },
      }).sort({ createdAt: -1 });
    }

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};
