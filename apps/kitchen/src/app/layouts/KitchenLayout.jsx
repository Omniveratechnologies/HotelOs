import { useState } from "react";
import { Outlet, useNavigate } from "react-router";
import { Sidebar } from "@hotelos/ui/components/Sidebar";
import { SubscriptionExpiredScreen } from "@hotelos/ui/SubscriptionExpiredScreen";
import { useSubscriptionBlock } from "@hotelos/ui/useSubscriptionBlock";

import { useSidebarStore } from "@hotelos/stores";
import { getStoredUser, clearAuth, subscriptionsApi } from "@hotelos/api";
import { useQuery, queryKeys } from "@hotelos/query";
import { AppProviders } from "../providers/AppProviders.jsx";
import { kitchenNavItems } from "./kitchenNavItems.js";

export default function KitchenLayout() {
  return (
    <AppProviders>
      <KitchenShell />
    </AppProviders>
  );
}

function KitchenShell() {
  const navigate = useNavigate();
  const user = getStoredUser();

  const isSidebarOpen = useSidebarStore((s) => s.isSidebarOpen);
  const closeSidebar = useSidebarStore((s) => s.closeSidebar);

  const [loggingOut, setLoggingOut] = useState(false);

  const {
    data: subData,
    error: subError,
    isLoading: subLoading,
  } = useQuery({
    queryKey: queryKeys.subscriptions.me(),
    queryFn: () => subscriptionsApi.fetchMySubscription(),
    retry: false,
  });
  const entitlements = subData?.entitlements || user?.entitlements;
  const subscriptionGate = useSubscriptionBlock({
    hotelId: user?.hotelId,
    fetchStatus: subscriptionsApi.fetchPublicHotelSubscriptionStatus,
    entitlements,
    error: subError,
    hotelName: user?.hotelName,
    enabled: !subLoading,
  });

  if (subscriptionGate.blocked) {
    return (
      <SubscriptionExpiredScreen
        ownerContact={subscriptionGate.ownerContact}
        hotelName={subscriptionGate.hotelName}
        message={subscriptionGate.message}
      />
    );
  }

  const handleLogout = () => {
    setLoggingOut(true);
    clearAuth();
    closeSidebar();
    navigate("/login", { replace: true });
  };

  return (
    <div
      className={`bg-background-50 min-h-screen ${isSidebarOpen ? "lg:pl-56" : "lg:pl-16"}`}
    >
      <Sidebar
        items={kitchenNavItems}
        brand={{ title: "HotelOS", subtitle: "Kitchen" }}
        user={{ name: user?.name || "Kitchen", role: "KITCHEN" }}
        onLogout={handleLogout}
        logoutLoading={loggingOut}
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  );
}
