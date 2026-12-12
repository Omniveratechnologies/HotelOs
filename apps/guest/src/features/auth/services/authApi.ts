import { apiRequest } from "@/services/apiClient";

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    username: string;
    role: string;
    hotelId: string;
    hotelName?: string | null;
    roomId: string | null;
    bookingStatus?: string;
    reservationNo?: string | null;
    mustChangePassword: boolean;
    entitlements?: {
      status?: string;
      isActive?: boolean;
      ownerContact?: {
        name?: string;
        email?: string;
        phone?: string;
      } | null;
    } | null;
  };
}

export interface KioskExchangeResponse {
  token: string;
  csrfToken: string;
  sessionType: string;
  hotelId: string;
  hotelName: string;
  kioskId: string;
  deviceId: string;
  tableId: string | null;
  roomId: string | null;
  roomNumber: string | null;
  roomType: string | null;
  targetDashboard: string;
  activeStay: boolean;
  guestToken: string | null;
  standbyToken?: string | null;
  user: {
    id: string;
    name: string;
    username: string;
    role: string;
    hotelId: string;
    roomId: string | null;
    mustChangePassword: boolean;
  } | null;
  reservationNo: string | null;
  expiresAt: string;
}

export async function login(
  username: string,
  password: string,
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function logout(): Promise<void> {
  await apiRequest("/auth/logout", { method: "POST" });
}

export async function forgotUsername(email: string): Promise<string> {
  const res = await apiRequest<{ success: boolean; message: string }>(
    "/auth/forgot-username",
    {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), portal: "GUEST" }),
    },
  );
  return res.message || "If an account exists, instructions have been sent.";
}

export async function forgotPassword(identifier: string): Promise<string> {
  const res = await apiRequest<{ success: boolean; message: string }>(
    "/auth/forgot-password",
    {
      method: "POST",
      body: JSON.stringify({ identifier: identifier.trim(), portal: "GUEST" }),
    },
  );
  return res.message || "If an account exists, instructions have been sent.";
}

export async function exchangeKioskHandoff(
  handoffCode: string,
): Promise<KioskExchangeResponse> {
  return apiRequest<KioskExchangeResponse>("/sessions/kiosk-exchange", {
    method: "POST",
    body: JSON.stringify({ handoffCode }),
  });
}

export interface KioskRoomStatusResponse {
  activeStay: boolean;
  guestToken: string | null;
  user: {
    id: string;
    name: string;
    username: string;
    role: string;
    hotelId: string;
    roomId: string | null;
    mustChangePassword: boolean;
  } | null;
  reservationNo?: string | null;
  roomId?: string | null;
}

/**
 * Idempotently checks if the room assigned to this kiosk has an active checked-in guest.
 * Authenticated via the kiosk's standbyToken. Safe to invoke repeatedly on page reload.
 */
export async function fetchKioskRoomStatus(
  standbyToken: string,
): Promise<KioskRoomStatusResponse> {
  return apiRequest<KioskRoomStatusResponse>("/sessions/kiosk-room-status", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${standbyToken}`,
    },
  });
}
