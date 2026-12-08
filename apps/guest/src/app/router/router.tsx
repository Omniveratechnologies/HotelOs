import { createBrowserRouter } from "react-router";
import { NotFound } from "@/components/NotFound";
import { RouteError } from "@/components/RouteError";
import { AppGate } from "../AppGate";

export const router = createBrowserRouter([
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
