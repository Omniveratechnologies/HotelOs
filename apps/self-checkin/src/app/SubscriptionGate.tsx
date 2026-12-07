import { Outlet, useSearchParams } from "react-router";
import { fetchPublicHotelSubscriptionStatus } from "@hotelos/api";
import { SubscriptionExpiredScreen } from "@hotelos/ui/SubscriptionExpiredScreen";
import { useSubscriptionBlock } from "@hotelos/ui/useSubscriptionBlock";

/**
 * The express check-in terminal has no staff session. When a kiosk launches it
 * with `?hotelId=…` (or the kiosk bridge supplies one), we can still check the
 * public subscription status and pause check-in for an expired property.
 */
function currentHotelId(searchParams: URLSearchParams): string | null {
  if (typeof window === "undefined") return null;
  const fromUrl = searchParams.get("hotelId");
  if (fromUrl) return fromUrl;
  const stored = window.sessionStorage.getItem("hotelId");
  if (stored) return stored;
  const bridge = window.kiosk as { hotelId?: string } | undefined;
  return bridge?.hotelId || null;
}

export default function SubscriptionGate() {
  const [searchParams] = useSearchParams();
  const hotelId = currentHotelId(searchParams);

  const gate = useSubscriptionBlock({
    hotelId,
    fetchStatus: fetchPublicHotelSubscriptionStatus,
    enabled: Boolean(hotelId),
  });

  if (gate.blocked) {
    return (
      <SubscriptionExpiredScreen
        ownerContact={gate.ownerContact}
        hotelName={gate.hotelName ?? undefined}
        message={gate.message ?? undefined}
        loginHref="/"
        loginLabel="Back to check-in start"
      />
    );
  }

  return <Outlet />;
}
