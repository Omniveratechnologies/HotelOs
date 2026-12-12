import { useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { Sidebar } from "@hotelos/ui/components/Sidebar";

import { useSidebarStore } from "@hotelos/stores";
import {
  getStoredUser,
  clearAuth,
  subscriptionsApi,
  listAccessibleHotels,
  switchHotel,
  storeAuth,
} from "@hotelos/api";
import { useQuery, useQueryClient, queryKeys } from "@hotelos/query";
import { AppProviders } from "../providers/AppProviders.jsx";
import {
  DASHBOARD_IDS,
  DASHBOARDS,
} from "@/features/intelligence/pms/data/pmsData";
import {
  POS_DASHBOARD_IDS,
  POS_DASHBOARDS,
} from "@/features/intelligence/pos/data/posData";
import {
  BI_DASHBOARD_IDS,
  BI_DASHBOARDS,
} from "@/features/intelligence/bi/data/biData";

const icon = (paths) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
  >
    {paths}
  </svg>
);

const items = [
  {
    label: "Dashboard",
    path: "/",
    icon: icon(
      <path d="M4 13h6V4H4v9zM14 20h6v-9h-6v9zM14 4v5h6V4h-6zM4 20h6v-5H4v5z" />,
    ),
  },
  {
    label: "Reservations",
    path: "/reservations",
    icon: icon(
      <path
        d="M4 5h16v15H4zM4 9h16M8 3v4M16 3v4"
        fill="none"
        strokeLinecap="round"
      />,
    ),
  },
  {
    label: "Guests",
    path: "/guests",
    icon: icon(
      <path
        d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    ),
  },
  {
    label: "Inventory",
    icon: icon(
      <path
        d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
        fill="none"
        strokeLinejoin="round"
      />,
    ),
    subMenu: [
      {
        label: "Rooms",
        path: "/rooms",
        icon: icon(
          <path
            d="M3 21V9l9-6 9 6v12M9 21v-6h6v6"
            fill="none"
            strokeLinejoin="round"
          />,
        ),
      },
      {
        label: "Room Types",
        path: "/room-types",
        icon: icon(
          <path
            d="M4 4h7v7H4V4zM13 4h7v4h-7V4zM13 10h7v10h-7V10zM4 13h7v7H4v-7z"
            strokeLinejoin="round"
          />,
        ),
      },
      {
        label: "Rate Plans",
        path: "/rate-plans",
        icon: icon(
          <path
            d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"
            strokeLinecap="round"
          />,
        ),
      },
    ],
  },
  // TODO: Pending route implementation in sub-admin router
  {
    label: "Housekeeping",
    path: "/housekeeping",
    icon: icon(
      <path
        d="M4 4l16 16M8 4l12 12M4 8l8 8"
        fill="none"
        strokeLinecap="round"
      />,
    ),
  },
  {
    label: "Staff",
    path: "/staff",
    icon: icon(
      <path
        d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    ),
  },
  {
    label: "Outlets",
    path: "/outlets",
    icon: icon(
      <path
        d="M3 9l9-6 9 6v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
        fill="none"
        strokeLinejoin="round"
      />,
    ),
  },
  {
    label: "Billing",
    path: "/billing",
    icon: icon(
      <path
        d="M2 7a2 2 0 012-2h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7zM2 11h20"
        fill="none"
        strokeLinejoin="round"
      />,
    ),
  },
  // TODO: Pending route implementation in sub-admin router
  {
    label: "Reports",
    path: "/reports",
    icon: icon(
      <path d="M4 20V10M11 20V4M18 20v-7" fill="none" strokeLinecap="round" />,
    ),
  },
  { section: "AI ANALYTICS", id: "ai-analytics-section" },
  {
    label: "PMS Intelligence",
    path: "/intelligence/pms/revenue",
    defaultOpen: true,
    icon: icon(
      <path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7" strokeLinecap="round" />,
    ),
    subMenu: DASHBOARD_IDS.map((id) => ({
      label: DASHBOARDS[id].title,
      path: `/intelligence/pms/${id}`,
    })),
  },
  {
    label: "POS Intelligence",
    path: "/intelligence/pos/sales",
    icon: icon(
      <path d="M3 4h2l2.2 10.2a2 2 0 002 1.6h8.6a2 2 0 002-1.6L22 8H6M10 20a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z" />,
    ),
    subMenu: POS_DASHBOARD_IDS.map((id) => ({
      label: POS_DASHBOARDS[id].title,
      path: `/intelligence/pos/${id}`,
    })),
  },
  {
    label: "Business Intelligence",
    path: "/intelligence/bi/total-revenue",
    icon: icon(
      <path d="M4 19V5m0 14h16M7 15l4-4 3 3 6-7" strokeLinecap="round" />,
    ),
    subMenu: BI_DASHBOARD_IDS.map((id) => ({
      label: BI_DASHBOARDS[id].title,
      path: `/intelligence/bi/${id}`,
    })),
  },
  {
    label: "Analytics Reports",
    path: "/intelligence/reports",
    icon: icon(
      <path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5" strokeLinecap="round" />,
    ),
  },
  {
    label: "Settings",
    path: "/settings",
    icon: icon(
      <path
        d="M12 15a3 3 0 100-6 3 3 0 000 6z
        M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    ),
  },
];

const INACTIVE_STATUSES = new Set(["EXPIRED", "SUSPENDED", "CANCELLED"]);
const RESTRICTED_PATHS = ["/billing", "/settings"];

function isRestrictedPath(pathname = "") {
  return RESTRICTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function HotelLayout() {
  return (
    <AppProviders>
      <HotelShell />
    </AppProviders>
  );
}

function HotelShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const user = getStoredUser();

  const isSidebarOpen = useSidebarStore((s) => s.isSidebarOpen);
  const closeSidebar = useSidebarStore((s) => s.closeSidebar);

  const [loggingOut, setLoggingOut] = useState(false);
  const [switchingHotel, setSwitchingHotel] = useState(false);
  const [switchError, setSwitchError] = useState("");

  const { data: subData, isLoading: subLoading } = useQuery({
    queryKey: queryKeys.subscriptions.me(),
    queryFn: () => subscriptionsApi.fetchMySubscription(),
    retry: false,
  });

  const { data: hotelsData } = useQuery({
    queryKey: ["accessible-hotels"],
    queryFn: listAccessibleHotels,
    retry: false,
  });

  const entitlements = subData?.entitlements || user?.entitlements;
  const hotels = hotelsData?.hotels || [];
  const activeHotelId = hotelsData?.activeHotelId || user?.hotelId;

  const status = entitlements?.status;
  const isInactive = INACTIVE_STATUSES.has(status);
  const isInGrace = Boolean(entitlements?.isInGrace) || status === "GRACE";
  const daysRemaining = entitlements?.daysRemaining;
  const isCountdown =
    !subLoading &&
    !isInactive &&
    status !== "PENDING_PAYMENT" &&
    (isInGrace ||
      entitlements?.expiringSoon === true ||
      (typeof daysRemaining === "number" &&
        daysRemaining >= 0 &&
        daysRemaining <= 14));

  // When a property is deactivated, no staff/operational screen remains
  // reachable from this shell — only Billing and the profile/logout footer.
  useEffect(() => {
    if (subLoading || !isInactive || isRestrictedPath(location.pathname)) {
      return;
    }
    navigate("/billing", { replace: true });
  }, [subLoading, isInactive, location.pathname, navigate]);

  const handleSwitchHotel = async (hotelId) => {
    if (!hotelId || hotelId === activeHotelId || switchingHotel) return;
    setSwitchingHotel(true);
    setSwitchError("");
    try {
      // The helper stores the new token and user (including entitlements).
      const switched = await switchHotel(hotelId);
      storeAuth(null, {
        ...getStoredUser(),
        hotelId: switched?.hotelId || hotelId,
        hotelName: switched?.hotelName,
        entitlements: switched?.entitlements,
      });
      queryClient.invalidateQueries();
      window.location.reload();
    } catch (err) {
      setSwitchError(
        `Could not switch property: ${err?.message || "please try again"}`,
      );
    } finally {
      setSwitchingHotel(false);
    }
  };

  const filteredItems = useMemo(() => {
    const features = Array.isArray(entitlements?.features)
      ? entitlements.features
      : null;
    // Fail closed: never show feature-gated menu items until live
    // entitlements have loaded. Showing the full menu first leaks PMS/BI
    // navigation to POS-only and expired properties.
    if (!features) return [];

    const isPosOnly = !entitlements?.pmsPlan && Boolean(entitlements?.posPlan);
    const FEATURE_BY_PATH = {
      "/reservations": "reservations",
      "/guests": "guest_crm",
      "/rooms": "room_management",
      "/room-types": "room_management",
      "/rate-plans": "room_management",
      "/housekeeping": "housekeeping",
      "/staff": "staff_management",
      "/outlets": "pos_access",
    };

    const featureFor = (path = "") => {
      if (path.startsWith("/intelligence/pos")) return "pos_access";
      if (
        path.startsWith("/intelligence/pms") ||
        path.startsWith("/intelligence/bi")
      )
        return "advanced_reports";
      if (path === "/reports") return "basic_reports";
      if (path === "/intelligence/reports") return "advanced_reports";
      return FEATURE_BY_PATH[path] || null;
    };

    // POS-only properties hide front-desk modules entirely; PMS properties
    // show them as locked upgrade items instead.
    const hiddenOnPosOnly = new Set([
      "reservations",
      "guest_crm",
      "room_management",
      "housekeeping",
      "advanced_reports",
    ]);

    const decorate = (item) => {
      const feature = featureFor(item.path || "");
      if (!feature || features?.includes(feature)) {
        if (!item.subMenu) return item;
        const subMenu = item.subMenu.map(decorate).filter(Boolean);
        return subMenu.length ? { ...item, subMenu } : null;
      }
      if (isPosOnly && hiddenOnPosOnly.has(feature)) return null;
      return {
        ...item,
        subMenu: undefined,
        locked: true,
        lockLabel: `${item.label}: included in higher plans or Nexus — upgrade in Billing.`,
        path: `/billing?intent=UPGRADE&feature=${feature}`,
      };
    };

    return items.map(decorate).filter(Boolean);
  }, [entitlements, subLoading]);

  const visibleItems = isInactive
    ? items.filter((item) => RESTRICTED_PATHS.includes(item.path))
    : filteredItems;

  const handleLogout = () => {
    setLoggingOut(true);
    clearAuth();
    closeSidebar();
    navigate("/login", { replace: true });
  };

  const owner = entitlements?.ownerContact || {};

  const propertySwitcher = (
    <div className="border-surface-200 bg-surface-50 mx-3 mt-3 mb-1 space-y-1 rounded-xl border p-2.5">
      <label
        htmlFor="hotel-switcher"
        className="text-brand-700/60 block text-[10px] font-semibold tracking-wider uppercase"
      >
        Property
      </label>
      <select
        id="hotel-switcher"
        value={activeHotelId || ""}
        disabled={switchingHotel || hotels.length === 0}
        onChange={(e) => handleSwitchHotel(e.target.value)}
        className="text-brand-900 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium disabled:opacity-70"
        title="Switch to another property you can access"
      >
        {hotels.length === 0 && (
          <option value={activeHotelId || ""}>
            {user?.hotelName || "Current property"}
          </option>
        )}
        {hotels.map((hotel) => (
          <option key={hotel._id} value={hotel._id}>
            {hotel.name}
            {hotel.status && hotel.status !== "ACTIVE"
              ? ` (${hotel.status})`
              : ""}
          </option>
        ))}
      </select>
      {switchError && (
        <p className="text-[10px] leading-snug text-rose-600">{switchError}</p>
      )}
    </div>
  );

  return (
    <div
      className={`bg-background-50 flex min-h-screen ${isSidebarOpen ? "lg:pl-56" : "lg:pl-16"}`}
    >
      <Sidebar
        items={visibleItems}
        brand={{
          title: "HotelOS",
          subtitle:
            user?.hotelName ||
            entitlements?.pmsPlan?.name ||
            entitlements?.posPlan?.name ||
            undefined,
        }}
        header={propertySwitcher}
        user={{ name: user?.name, role: user?.role }}
        onLogout={handleLogout}
        logoutLoading={loggingOut}
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {!subLoading && isInactive && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-200 bg-rose-50 px-6 py-3 text-xs font-medium text-rose-900"
          >
            <span className="max-w-2xl leading-relaxed">
              This property&apos;s subscription is{" "}
              {String(status).toLowerCase()}. Only Billing and your profile
              remain available. To renew, contact the owner or manager
              {owner.email ? ` at ${owner.email}` : ""}
              {owner.phone ? ` or ${owner.phone}` : ""}. Property owners can
              sign in and renew instantly in Billing.
            </span>
            <Link
              to="/billing"
              className="rounded-lg bg-rose-800 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
            >
              Renew in Billing
            </Link>
          </div>
        )}

        {isCountdown && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-6 py-2.5 text-xs font-medium text-amber-900">
            <span>
              {isInGrace
                ? `Grace period active — renew to avoid losing access${entitlements?.graceEndsAt ? ` (grace ends ${formatDate(entitlements.graceEndsAt)})` : ""}.`
                : `Your subscription expires in ${daysRemaining} day${daysRemaining === 1 ? "" : "s"}.`}
              Only 14 days remain to renew without interruption.
            </span>
            <Link
              to="/billing"
              className="rounded-lg bg-amber-900 px-3 py-1 font-semibold text-white hover:bg-amber-800"
            >
              Renew now
            </Link>
          </div>
        )}

        {!subLoading && status === "PENDING_PAYMENT" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-6 py-2.5 text-xs font-medium text-amber-900">
            <span>
              Your subscription payment is pending. Complete Cashfree checkout
              to unlock all features.
            </span>
            <Link
              to="/billing"
              className="rounded-lg bg-amber-900 px-3 py-1 font-semibold text-white hover:bg-amber-800"
            >
              Go to Billing
            </Link>
          </div>
        )}
        {(() => {
          const features = Array.isArray(entitlements?.features)
            ? entitlements.features
            : null;
          // Fail closed: never render a feature-gated route until live
          // subscription data has loaded and been verified.
          if (subLoading) {
            return (
              <div className="flex flex-1 items-center justify-center p-8">
                <p className="text-sm text-slate-500">
                  Checking your plan access…
                </p>
              </div>
            );
          }
          if (!features) {
            return (
              <div className="flex flex-1 items-center justify-center p-8">
                <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
                  <h2 className="font-display text-brand-900 text-lg font-bold">
                    Unable to verify plan access
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Your subscription details could not be loaded. Refresh to
                    try again.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="bg-brand-900 hover:bg-brand-800 mt-4 rounded-lg px-4 py-2 text-sm font-semibold text-white"
                  >
                    Refresh
                  </button>
                </div>
              </div>
            );
          }
          const p = location.pathname;
          let needed = null;
          if (p === "/reservations") needed = "reservations";
          else if (p === "/guests") needed = "guest_crm";
          else if (["/rooms", "/room-types", "/rate-plans"].includes(p))
            needed = "room_management";
          else if (p === "/housekeeping") needed = "housekeeping";
          else if (p === "/outlets" || p.startsWith("/intelligence/pos"))
            needed = "pos_access";
          else if (
            p === "/reports" ||
            p === "/intelligence/reports" ||
            p.startsWith("/intelligence/pms") ||
            p.startsWith("/intelligence/bi")
          )
            needed = "advanced_reports";

          if (needed && !features.includes(needed)) {
            return (
              <div className="flex flex-1 items-center justify-center p-8">
                <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
                  <h2 className="font-display text-brand-900 text-lg font-bold">
                    Module not included in current plan
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Your current plan (
                    {entitlements?.pmsPlan?.name ||
                      entitlements?.posPlan?.name ||
                      "Active Plan"}
                    ) does not include access to{" "}
                    <span className="font-mono font-semibold">{needed}</span>.
                  </p>
                  <Link
                    to={`/billing?intent=UPGRADE&feature=${needed}`}
                    className="bg-brand-900 hover:bg-brand-800 mt-5 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Upgrade in Billing
                  </Link>
                </div>
              </div>
            );
          }
          return <Outlet />;
        })()}
      </div>
    </div>
  );
}
