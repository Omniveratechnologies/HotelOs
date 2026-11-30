import { useState } from "react";
import { Outlet, useNavigate } from "react-router";
import { Sidebar } from "@hotelos/ui/components/Sidebar";

import { useSidebarStore } from "@hotelos/stores";
import { getStoredUser, clearAuth } from "@hotelos/api";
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

  const handleLogout = () => {
    setLoggingOut(true);
    clearAuth();
    closeSidebar();
    navigate("/login", { replace: true });
  };

  return (
    <div className="bg-background-50 flex min-h-screen">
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
