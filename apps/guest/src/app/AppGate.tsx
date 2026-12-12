import { Outlet } from "react-router";
import { API_BASE_URL } from "@/config/api";
import { LoginPage } from "@/features/auth/components/LoginPage";
import { useAuth } from "@/features/auth/context/useAuth";
import { GuestDashboardProvider } from "@/features/guest-dashboard/context/GuestDashboardContext";
import { KioskRoomStandby } from "@/features/kiosk/components/KioskRoomStandby";
import { SubscriptionExpiredScreen } from "@hotelos/ui/SubscriptionExpiredScreen";
import { useSubscriptionBlock } from "@hotelos/ui/useSubscriptionBlock";

async function fetchPublicSubscriptionStatus(hotelId: string) {
  const res = await fetch(
    `${API_BASE_URL}/subscriptions/public-status/${encodeURIComponent(hotelId)}`,
  );
  if (!res.ok) return null;
  return res.json();
}

export function AppGate() {
  const {
    user,
    loading,
    error,
    isKiosk,
    kioskIdle,
    kioskInfo,
    refreshKioskSession,
  } = useAuth();

  const subscriptionGate = useSubscriptionBlock({
    hotelId: user?.hotelId || kioskInfo?.hotelId || null,
    fetchStatus: fetchPublicSubscriptionStatus,
    entitlements: user?.entitlements,
    error: error ? { message: error } : null,
    hotelName: user?.hotelName || kioskInfo?.hotelName || null,
    enabled: !loading,
  });

  if (subscriptionGate.blocked) {
    return (
      <SubscriptionExpiredScreen
        ownerContact={subscriptionGate.ownerContact}
        hotelName={subscriptionGate.hotelName ?? undefined}
        message={subscriptionGate.message ?? undefined}
      />
    );
  }

  if (loading) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  // If in kiosk mode and the room has no active checked-in guest -> render In-Room Standby Welcome Screen
  if (isKiosk && (kioskIdle || !user)) {
    return (
      <KioskRoomStandby
        roomNumber={kioskInfo?.roomNumber}
        roomType={kioskInfo?.roomType}
        hotelName={kioskInfo?.hotelName}
        onRefreshSession={refreshKioskSession}
      />
    );
  }

  if (!user) return <LoginPage />;

  return (
    <GuestDashboardProvider>
      <Outlet />
    </GuestDashboardProvider>
  );
}
