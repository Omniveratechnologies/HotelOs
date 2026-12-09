// oxlint-disable react/only-export-components
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/context/AuthContext";
import { useAuth } from "@/context/useAuth";
import { GuestDashboardProvider } from "@/context/GuestDashboardContext";
import { LoginPage } from "@/components/auth/LoginPage";
import { KioskRoomStandby } from "@/components/kiosk/KioskRoomStandby";
import { SubscriptionExpiredScreen } from "../../../../packages/ui/src/SubscriptionExpiredScreen.jsx";
import { useSubscriptionBlock } from "../../../../packages/ui/src/useSubscriptionBlock.jsx";
import { API_BASE_URL } from "@/config/api";

async function fetchPublicSubscriptionStatus(hotelId: string) {
  const res = await fetch(
    `${API_BASE_URL}/subscriptions/public-status/${encodeURIComponent(hotelId)}`,
  );
  if (!res.ok) return null;
  return res.json();
}

function NotFoundComponent() {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-foreground text-7xl font-bold">404</h1>
        <h2 className="text-foreground mt-4 text-xl font-semibold">
          Page not found
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({
  error,
  reset,
}: {
  error: unknown;
  reset?: () => void;
}) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-foreground text-xl font-semibold tracking-tight">
          This page didn't load
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Something went wrong on our end. You can try refreshing or head back
          home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset?.();
            }}
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            Try again
          </button>

          <Link
            to="/"
            className="border-input bg-background text-foreground hover:bg-accent inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm font-medium transition-colors"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: "Guest Harmony Portal" },
        {
          name: "description",
          content:
            "Guest services portal for room requests and status updates.",
        },
        { property: "og:title", content: "Guest Harmony Portal" },
        {
          property: "og:description",
          content:
            "Guest services portal for room requests and status updates.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossOrigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Manrope:wght@400;500;600;700&display=swap",
        },
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/favicon.png", type: "image/png" },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  },
);

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script src="https://sdk.cashfree.com/js/v3/cashfree.js" />
        <script src="https://checkout.razorpay.com/v1/checkout.js" />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AppGate() {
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

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppGate />
      </AuthProvider>
    </QueryClientProvider>
  );
}
