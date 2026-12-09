/**
 * Real HotelOS Backend API Service for Kiosk Terminals.
 */
import {
  HeartbeatPayload,
  HeartbeatResponsePayload,
  PairingRequestPayload,
  PairingResponsePayload,
} from "@/types";

function cleanUrl(baseUrl: string, endpoint: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  const path = endpoint.replace(/^\/+/, "");
  return `${base}/${path}`;
}

export interface PublicSubscriptionStatus {
  hotelId: string;
  status: string;
  isActive: boolean;
  daysRemaining?: number;
  expiringSoon?: boolean;
  ownerContact?: { name?: string; email?: string; phone?: string } | null;
}

export interface KioskStatusApiResponse {
  success: boolean;
  data: {
    id?: string;
    deviceId?: string;
    name?: string;
    status: "ONLINE" | "MAINTENANCE" | "DISABLED";
    targetDashboard?: string;
    assignedUrl?: string;
  };
}

export const kioskApi = {
  /**
   * Public subscription status for the paired property (no device token needed).
   */
  async fetchPublicSubscriptionStatus(
    serverUrl: string,
    hotelId: string,
  ): Promise<PublicSubscriptionStatus | null> {
    const url = cleanUrl(
      serverUrl,
      `/api/v1/subscriptions/public-status/${encodeURIComponent(hotelId)}`,
    );
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) return null;
      return (await res.json()) as PublicSubscriptionStatus;
    } catch {
      return null;
    }
  },

  /**
   * One-time pairing against POST /api/v1/kiosks/pair
   */
  async pairDevice(
    serverUrl: string,
    payload: PairingRequestPayload,
  ): Promise<PairingResponsePayload> {
    const url = cleanUrl(serverUrl, "/api/v1/kiosks/pair");

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || `Pairing failed (HTTP ${res.status})`);
    }

    return data;
  },

  /**
   * Periodic heartbeat against POST /api/v1/kiosks/heartbeat
   */
  async sendHeartbeat(
    serverUrl: string,
    token: string,
    payload: HeartbeatPayload,
  ): Promise<HeartbeatResponsePayload> {
    const url = cleanUrl(serverUrl, "/api/v1/kiosks/heartbeat");

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || `Heartbeat failed (HTTP ${res.status})`);
    }

    return data;
  },

  /**
   * Terminal status fetch against GET /api/v1/kiosks/status
   */
  async getStatus(
    serverUrl: string,
    token: string,
  ): Promise<KioskStatusApiResponse> {
    const url = cleanUrl(serverUrl, "/api/v1/kiosks/status");

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(
        data.message || `Status fetch failed (HTTP ${res.status})`,
      );
    }

    return data;
  },

  /**
   * Requests a cryptographically random, single-use 60-second handoff code
   * for securely authenticating the embedded dashboard WebView.
   */
  async getHandoffCode(
    serverUrl: string,
    token: string,
  ): Promise<{ handoffCode: string; expiresInSeconds: number }> {
    const url = cleanUrl(serverUrl, "/api/v1/kiosks/handoff-code");

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const json = await res.json();
    if (!res.ok || !json.data?.handoffCode) {
      throw new Error(
        json.message || `Handoff code request failed (HTTP ${res.status})`,
      );
    }

    return json.data;
  },
};
