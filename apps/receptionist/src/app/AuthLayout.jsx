import { Navigate, Outlet, useLocation } from "react-router";
import { clearAuth, getStoredUser, isAuthenticated } from "@hotelos/api";

export default function AuthLayout() {
  const location = useLocation();
  const user = getStoredUser();

  if (!isAuthenticated() || user?.role !== "RECEPTIONIST") {
    if (isAuthenticated()) clearAuth();
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // POS-only plans have no front desk. Block the app even for an existing token.
  const features = user?.entitlements?.features;
  if (Array.isArray(features) && !features.includes("receptionist_access")) {
    const owner = user?.entitlements?.ownerContact || {};
    return (
      <main className="bg-background-50 flex min-h-screen items-center justify-center p-6">
        <div className="border-surface-200 max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          <h1 className="text-brand-900 text-xl font-bold">
            Receptionist access is not in your plan
          </h1>
          <p className="text-brand-700/80 mt-3 text-sm leading-relaxed">
            This property&apos;s current plan does not include the front-desk
            team or receptionist app. Please contact the property owner
            {owner.email ? ` at ${owner.email}` : ""}
            {owner.phone ? ` or ${owner.phone}` : ""} to upgrade.
          </p>
          <a
            href={import.meta.env.VITE_SUB_ADMIN_URL || "http://localhost:5174"}
            className="bg-brand-900 mt-6 inline-flex rounded-xl px-5 py-3 text-sm font-semibold text-white"
          >
            Owner sign-in
          </a>
        </div>
      </main>
    );
  }

  return <Outlet />;
}
