declare module "@hotelos/utils";

// The shared UI package is not a declared dependency of the guest portal, so
// its source is imported directly. These declarations keep the portal strict
// TypeScript build happy without adding a package dependency.
declare module "*SubscriptionExpiredScreen.jsx" {
  import type { ComponentType } from "react";

  export interface OwnerContact {
    name?: string;
    email?: string;
    phone?: string;
  }

  export const SubscriptionExpiredScreen: ComponentType<{
    ownerContact?: OwnerContact;
    hotelName?: string;
    message?: string | null;
    loginHref?: string;
    loginLabel?: string;
    fullPage?: boolean;
    className?: string;
  }>;
  export function getSubscriptionBlockInfo(error: unknown): {
    code: string;
    status?: string;
    message: string;
    ownerContact: OwnerContact;
  } | null;
  export function isSubscriptionInactive(status?: string): boolean;
  const SubscriptionExpiredScreenDefault: ComponentType<{
    ownerContact?: OwnerContact;
    hotelName?: string;
    message?: string | null;
    loginHref?: string;
    loginLabel?: string;
    fullPage?: boolean;
    className?: string;
  }>;
  export default SubscriptionExpiredScreenDefault;
}

declare module "*useSubscriptionBlock.jsx" {
  export interface OwnerContact {
    name?: string;
    email?: string;
    phone?: string;
  }

  export function useSubscriptionBlock(options: {
    hotelId?: string | null;
    fetchStatus?: ((hotelId: string) => Promise<unknown>) | null;
    entitlements?: unknown;
    error?: unknown;
    hotelName?: string | null;
    enabled?: boolean;
  }): {
    blocked: boolean;
    ownerContact: OwnerContact;
    message: string | null;
    hotelName: string | null;
    status: string | null;
  };
}

interface HotelOSKioskBridge {
  readonly isKiosk: true;
  readonly platform: "hotelos";
  readonly version: string;
  readonly handoffCode?: string;
  readonly deviceId?: string;
}

interface Window {
  kiosk?: HotelOSKioskBridge;
}
