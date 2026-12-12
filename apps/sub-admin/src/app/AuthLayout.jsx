import { Navigate, Outlet, useLocation } from "react-router";

import { clearAuth, getStoredUser, isAuthenticated } from "@hotelos/api";

export default function AuthLayout() {
  const location = useLocation();
  const user = getStoredUser();

  if (!isAuthenticated() || user?.role !== "SUB_ADMIN") {
    if (isAuthenticated()) clearAuth();
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
