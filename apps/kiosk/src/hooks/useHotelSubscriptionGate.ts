import { useEffect, useState } from "react";
import { kioskApi } from "@/services/kioskApi";

export interface OwnerContact {
  name?: string;
  email?: string;
  phone?: string;
}

export interface SubscriptionBlock {
  status: string;
  ownerContact: OwnerContact;
}

const ACTIVE_STATUSES = new Set(["ACTIVE", "TRIAL", "GRACE"]);

/**
 * Checks the public subscription status of the property paired with this
 * terminal. No new backend route is used and a failed lookup never hides the
 * terminal behind a blank screen.
 */
export function useHotelSubscriptionGate(
  serverUrl?: string,
  hotelId?: string,
  enabled = true,
): SubscriptionBlock | null {
  const [snapshot, setSnapshot] = useState<{
    key: string;
    block: SubscriptionBlock | null;
  }>({ key: "", block: null });
  const key = `${serverUrl || ""}|${hotelId || ""}`;

  useEffect(() => {
    let active = true;
    if (!enabled || !serverUrl || !hotelId) {
      return () => {
        active = false;
      };
    }

    kioskApi
      .fetchPublicSubscriptionStatus(serverUrl, hotelId)
      .then((status) => {
        if (!active) return;
        const block =
          status && !ACTIVE_STATUSES.has(status.status)
            ? {
                status: status.status,
                ownerContact: status.ownerContact || {},
              }
            : null;
        setSnapshot({ key, block });
      })
      .catch(() => {
        // Network/offline: keep the terminal usable.
      });

    return () => {
      active = false;
    };
  }, [serverUrl, hotelId, enabled, key]);

  return snapshot.key === key ? snapshot.block : null;
}
