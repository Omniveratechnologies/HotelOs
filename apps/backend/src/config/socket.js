import { Server } from "socket.io";
import { socketAuth } from "#/shared/middleware/socket-auth.middleware.js";
import KioskDevice from "#/modules/kiosks/models/KioskDevice.js";
import { resolveKioskAssignedUrl } from "#/modules/kiosks/config/kioskDashboards.js";
import logger from "#/utils/logger.js";
import { env } from "#/config/env.js";

let io;

// Strict allowlist for browser Socket.IO clients. In production an explicit
// SOCKET_CORS_ORIGINS is required — reflecting arbitrary origins would let
// any site open an authenticated socket and read hotel/guest rooms.
function resolveOrigins() {
  const origins = process.env.SOCKET_CORS_ORIGINS;
  if (!origins || origins.trim() === "*") {
    if (env.nodeEnv === "production") {
      throw new Error(
        "SOCKET_CORS_ORIGINS must be set to an explicit allowlist in production",
      );
    }
    return true; // local dev / LAN only
  }
  const allowedOrigins = new Set(
    origins
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
  return (origin, callback) => {
    // Non-browser clients (Expo / React Native kiosks) still authenticate
    // via socketAuth; they simply have no Origin header.
    if (!origin) return callback(null, true);
    if (allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by Socket.IO CORS"), false);
  };
}

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: resolveOrigins(),
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    const { userId, role, hotelId } = socket.data;

    if (role !== "GUEST" && hotelId) {
      socket.join(`hotel:${hotelId}`);
    }

    if (role === "GUEST" && userId) {
      socket.join(`guest:${userId}`);
    }

    // When a kiosk connects, immediately push its latest database configuration/status
    // so any changes made while the device was offline are applied in real time
    if (role === "KIOSK" && socket.data.kioskId) {
      KioskDevice.findById(socket.data.kioskId)
        .lean()
        .then((kiosk) => {
          if (kiosk) {
            socket.emit("device:config-updated", {
              status: kiosk.status,
              targetDashboard: kiosk.targetDashboard,
              assignedUrl: resolveKioskAssignedUrl(kiosk),
            });
          }
          return kiosk;
        })
        .catch((err) => {
          logger.warn(
            "[socket] Failed to push initial config to connected kiosk:",
            err?.message,
          );
        });
    }
  });

  return io;
}

export function getIo() {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}
