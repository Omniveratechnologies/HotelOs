import { createBrowserRouter } from "react-router";
import { NotFound } from "@/components/NotFound";
import { RouteError } from "@/components/RouteError";
import { AppGate } from "../AppGate";

export const router = createBrowserRouter([
  {
    path: "/reset-password",
    errorElement: <RouteError />,
    lazy: async () => {
      const { ResetPasswordPage } =
        await import("@/features/auth/components/ResetPasswordPage");
      return { Component: ResetPasswordPage };
    },
  },
  {
    element: <AppGate />,
    errorElement: <RouteError />,
    children: [
      {
        path: "/",
        lazy: async () => {
          const { GuestDashboardPage } =
            await import("@/features/guest-dashboard/pages/GuestDashboardPage");
          return { Component: GuestDashboardPage };
        },
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);
