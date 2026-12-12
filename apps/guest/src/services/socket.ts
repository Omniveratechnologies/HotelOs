import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "@/config/api";
import { getStoredToken } from "@/services/apiClient";
import type {
  Order,
  ServiceRequest,
} from "@/features/guest-dashboard/types/guest-dashboard";

export type GuestSocketHandlers = {
  onOrderCreated?: (order: Order) => void;
  onOrderUpdated?: (order: Order) => void;
  onRequestCreated?: (request: ServiceRequest) => void;
  onRequestUpdated?: (request: ServiceRequest) => void;
  onDndUpdated?: (dndEnabled: boolean) => void;
  onStayStatusUpdated?: (data: { status: string; roomId?: string }) => void;
  onKioskGuestCheckedIn?: (data: unknown) => void;
  onKioskGuestCheckedOut?: (data: unknown) => void;
};

function getSocketUrl() {
  return API_BASE_URL.replace(/\/api\/v1\/?$/, "");
}

type HandlerEntry = {
  id: string;
  handlers: GuestSocketHandlers;
};

let sharedSocket: Socket | null = null;
const subscribers = new Map<string, HandlerEntry>();

function attachHandlers(
  socket: Socket,
  handlers: Partial<GuestSocketHandlers>,
) {
  if (handlers.onOrderCreated)
    socket.on("order:created", handlers.onOrderCreated);
  if (handlers.onOrderUpdated)
    socket.on("order:updated", handlers.onOrderUpdated);
  if (handlers.onRequestCreated)
    socket.on("serviceRequest:created", handlers.onRequestCreated);
  if (handlers.onRequestUpdated)
    socket.on("serviceRequest:updated", handlers.onRequestUpdated);
  if (handlers.onDndUpdated) {
    socket.on("dnd:updated", (data: { dndEnabled: boolean }) => {
      handlers.onDndUpdated?.(data.dndEnabled);
    });
  }
  if (handlers.onStayStatusUpdated)
    socket.on("stay:status-updated", handlers.onStayStatusUpdated);
  if (handlers.onKioskGuestCheckedIn)
    socket.on("kiosk:guest-checked-in", handlers.onKioskGuestCheckedIn);
  if (handlers.onKioskGuestCheckedOut)
    socket.on("kiosk:guest-checked-out", handlers.onKioskGuestCheckedOut);
}

function detachHandlers(
  socket: Socket,
  handlers: Partial<GuestSocketHandlers>,
) {
  if (handlers.onOrderCreated)
    socket.off("order:created", handlers.onOrderCreated);
  if (handlers.onOrderUpdated)
    socket.off("order:updated", handlers.onOrderUpdated);
  if (handlers.onRequestCreated)
    socket.off("serviceRequest:created", handlers.onRequestCreated);
  if (handlers.onRequestUpdated)
    socket.off("serviceRequest:updated", handlers.onRequestUpdated);
  if (handlers.onDndUpdated) socket.off("dnd:updated");
  if (handlers.onStayStatusUpdated) socket.off("stay:status-updated");
  if (handlers.onKioskGuestCheckedIn)
    socket.off("kiosk:guest-checked-in", handlers.onKioskGuestCheckedIn);
  if (handlers.onKioskGuestCheckedOut)
    socket.off("kiosk:guest-checked-out", handlers.onKioskGuestCheckedOut);
}

function ensureSocket(token: string | null) {
  if (!sharedSocket) {
    sharedSocket = io(getSocketUrl(), {
      auth: { token },
      transports: ["websocket", "polling"],
      autoConnect: false,
    });
    // Attach all currently-subscribed handlers.
    subscribers.forEach((entry) =>
      attachHandlers(sharedSocket!, entry.handlers),
    );
    sharedSocket!.connect();
  }
}

let nextCallerId = 0;

/**
 * Connect (or reuse) the single shared Socket.IO connection.
 * Multiple contexts (AuthContext for kiosk events, GuestDashboardContext for
 * order/request/DND events) previously each opened their own socket. This
 * keeps one connection alive while at least one caller is subscribed.
 *
 * Returns `{ socket, release }`. `release` must be called when the caller
 * unmounts so its handlers are detached and the socket is closed when no
 * subscribers remain.
 */
export function connectGuestSocket(
  handlers: GuestSocketHandlers,
  customToken?: string,
): { socket: Socket; release: () => void } {
  const callerId = String(nextCallerId++);
  const token =
    customToken ||
    getStoredToken() ||
    (typeof window !== "undefined"
      ? sessionStorage.getItem("kiosk_standby_token")
      : null);

  subscribers.set(callerId, { id: callerId, handlers });

  if (!sharedSocket) {
    ensureSocket(token);
  } else {
    // Socket already live: attach this caller's handlers to it.
    attachHandlers(sharedSocket, handlers);
  }

  const socket = sharedSocket!;

  const release = () => {
    const entry = subscribers.get(callerId);
    if (entry) {
      detachHandlers(socket, entry.handlers);
      subscribers.delete(callerId);
    }
    if (subscribers.size === 0 && sharedSocket) {
      sharedSocket.removeAllListeners();
      sharedSocket.disconnect();
      sharedSocket = null;
    }
  };

  return { socket, release };
}

/** Backward-compatible shim: callers that ignore the return value leak the
 *  socket until page reload. Prefer destructuring `{ socket, release }`. */
export function connectGuestSocketLegacy(
  handlers: GuestSocketHandlers,
  customToken?: string,
): Socket {
  return connectGuestSocket(handlers, customToken).socket;
}

export function disconnectGuestSocket(socket: Socket | null): void {
  // No-op kept for callers that still call the old signature; the socket is
  // now managed by `release()` from `connectGuestSocket`.
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
  }
}
