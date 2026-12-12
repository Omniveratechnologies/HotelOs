import { createBrowserRouter } from "react-router";

import AuthLayout from "../AuthLayout.jsx";
import KitchenLayout from "../layouts/KitchenLayout.jsx";
import { ErrorScreen } from "@hotelos/ui/ErrorScreen";
import { LoadingScreen } from "@hotelos/ui/components/LoadingScreen";

export function lazyPage(importer) {
  return async () => {
    const { default: Component } = await importer();

    return {
      Component,
    };
  };
}

const menuRoute = (section) => ({
  lazy: lazyPage(() => import("../../features/menu/pages/MenuRoute.jsx")),
  loader: () => ({ section }),
});

const billingRoute = (section) => ({
  lazy: lazyPage(() => import("../../features/billing/pages/BillingRoute.jsx")),
  loader: () => ({ section }),
});

export const router = createBrowserRouter([
  {
    errorElement: <ErrorScreen />,
    HydrateFallback: LoadingScreen,
    children: [
      {
        path: "/login",
        lazy: lazyPage(() => import("../../features/auth/pages/LoginPage.jsx")),
      },
      {
        path: "/reset-password",
        lazy: lazyPage(
          () => import("../../features/auth/pages/ResetPasswordPage.jsx"),
        ),
      },
      {
        element: <AuthLayout />,
        children: [
          {
            element: <KitchenLayout />,
            children: [
              {
                index: true,
                lazy: lazyPage(
                  () =>
                    import("../../features/dashboard/pages/DashboardPage.jsx"),
                ),
              },
              {
                path: "/kitchen-display",
                lazy: lazyPage(
                  () =>
                    import("../../features/dashboard/pages/KitchenDisplayPage.jsx"),
                ),
              },
              {
                path: "/settings",
                lazy: lazyPage(
                  () =>
                    import("../../features/settings/pages/SettingsPage.jsx"),
                ),
              },

              // Orders
              {
                path: "/orders/all-orders",
                lazy: lazyPage(
                  () => import("../../features/orders/pages/AllOrdersPage.jsx"),
                ),
              },
              {
                path: "/orders/new-orders",
                lazy: lazyPage(
                  () => import("../../features/orders/pages/NewOrdersPage.jsx"),
                ),
              },
              {
                path: "/orders/in-progress",
                lazy: lazyPage(
                  () =>
                    import("../../features/orders/pages/InProgressPage.jsx"),
                ),
              },
              {
                path: "/orders/completed",
                lazy: lazyPage(
                  () => import("../../features/orders/pages/CompletedPage.jsx"),
                ),
              },
              {
                path: "/orders/cancelled",
                lazy: lazyPage(
                  () => import("../../features/orders/pages/CancelledPage.jsx"),
                ),
              },
              {
                path: "/orders/:id",
                lazy: lazyPage(
                  () =>
                    import("../../features/orders/pages/OrderDetailPage.jsx"),
                ),
              },

              // Tables & standalone menu entry
              {
                path: "/add-tables",
                lazy: lazyPage(
                  () => import("../../features/tables/pages/AddTablesPage.jsx"),
                ),
              },
              {
                path: "/add-menu",
                lazy: lazyPage(
                  () => import("../../features/menu/pages/AddMenuPage.jsx"),
                ),
              },

              // Menu (loader-driven sections)
              {
                path: "/menu/manage-menu",
                ...menuRoute("manage"),
              },
              {
                path: "/menu/categories",
                ...menuRoute("categories"),
              },
              {
                path: "/menu/add-ons",
                ...menuRoute("modifiers"),
              },
              {
                path: "/menu/pricing-taxes",
                ...menuRoute("pricing"),
              },
              {
                path: "/menu/availability",
                ...menuRoute("availability"),
              },
              {
                path: "/menu/upselling",
                ...menuRoute("upselling"),
              },

              // Billing (loader-driven sections)
              {
                path: "/billing/new-bill",
                ...billingRoute("new"),
              },
              {
                path: "/billing/all-bills",
                ...billingRoute("bills"),
              },
              {
                path: "/billing/room-charges",
                ...billingRoute("rooms"),
              },
              {
                path: "/billing/payments",
                ...billingRoute("payments"),
              },
              {
                path: "/billing/refunds",
                ...billingRoute("refunds"),
              },
              {
                path: "/billing/kot-history",
                ...billingRoute("kots"),
              },
              {
                path: "/billing/tax-discounts",
                ...billingRoute("tax"),
              },
              {
                path: "/billing/settings",
                ...billingRoute("settings"),
              },

              // Inventory
              {
                path: "/inventory/stock-overview",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/StockOverviewPage.jsx"),
                ),
              },
              {
                path: "/inventory/add-stock",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/AddReceiveStockPage.jsx"),
                ),
              },
              {
                path: "/inventory/stock-out",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/StockOutUsagePage.jsx"),
                ),
              },
              {
                path: "/inventory/recipes",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/RecipeListsPage.jsx"),
                ),
              },
              {
                path: "/inventory/recipe/add",
                lazy: lazyPage(
                  () => import("../../features/inventory/pages/RecipePage.jsx"),
                ),
              },
              {
                path: "/inventory/recipe/:id/edit",
                lazy: lazyPage(
                  () => import("../../features/inventory/pages/RecipePage.jsx"),
                ),
              },
              {
                path: "/inventory/low-stock-items",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/LowStockItemsPage.jsx"),
                ),
              },
              {
                path: "/inventory/add-item",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/AddInventoryItemPage.jsx"),
                ),
              },
              {
                path: "/inventory/add-item/:id/edit",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/AddInventoryItemPage.jsx"),
                ),
              },
              {
                path: "/inventory/suppliers",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/SuppliersPage.jsx"),
                ),
              },
              {
                path: "/inventory/suppliers/add-suppliers",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/AddSuppliersPage.jsx"),
                ),
              },
              {
                path: "/inventory/suppliers/edit-suppliers/:id",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/AddSuppliersPage.jsx"),
                ),
              },
              {
                path: "/inventory/purchase-orders",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/PurchaseOrderPage.jsx"),
                ),
              },
              {
                path: "/inventory/purchase-orders/create-purchase-order",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/CreatePurchaseOrderPage.jsx"),
                ),
              },
              {
                path: "/inventory/purchase-orders/:id/edit",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/CreatePurchaseOrderPage.jsx"),
                ),
              },
              {
                path: "/inventory/purchase-orders/:id",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/PurchaseOrderDetailPage.jsx"),
                ),
              },
              {
                path: "/inventory/stock-adjustment",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/StockAdjustmentPage.jsx"),
                ),
              },
              {
                path: "/inventory/wastage",
                lazy: lazyPage(
                  () =>
                    import("../../features/inventory/pages/WastagePage.jsx"),
                ),
              },

              // Staff management
              {
                path: "/manage-staff/dashboard",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/ManageStaffDashboardPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/staff-management/all-staff",
                lazy: lazyPage(
                  () => import("../../features/staff/pages/AllStaffPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/staff-management/add-staff",
                lazy: lazyPage(
                  () => import("../../features/staff/pages/AddStaffPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/staff-management/edit-staff/:id",
                lazy: lazyPage(
                  () => import("../../features/staff/pages/AddStaffPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/staff-management/departments",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/DepartmentsPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/staff-management/designations",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/DesignationsPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/attendance/attendance-history",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/AttendanceHistoryPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/attendance/attendance-devices",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/AttendanceDevicesPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/leave-management",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/LeaveManagementPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/shift-schedule",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/ShiftSchedulePage.jsx"),
                ),
              },
              {
                path: "/manage-staff/holidays",
                lazy: lazyPage(
                  () => import("../../features/staff/pages/HolidaysPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/face-recognition",
                lazy: lazyPage(
                  () =>
                    import("../../features/staff/pages/RegisterFacePage.jsx"),
                ),
              },

              // Staff reports (the only working reports routes)
              {
                path: "/manage-staff/reports/daily-report",
                lazy: lazyPage(
                  () =>
                    import("../../features/reports/pages/DailyAttendanceReportPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/reports/monthly-reports",
                lazy: lazyPage(
                  () =>
                    import("../../features/reports/pages/MonthlyAttendanceReportPage.jsx"),
                ),
              },
              {
                path: "/manage-staff/reports/export-reports",
                lazy: lazyPage(
                  () =>
                    import("../../features/reports/pages/ExportReportsPage.jsx"),
                ),
              },
            ],
          },
        ],
      },
      {
        path: "*",
        lazy: async () => {
          const { NotFound } = await import("@hotelos/ui/pages/NotFound");

          return { Component: NotFound };
        },
      },
    ],
  },
]);
