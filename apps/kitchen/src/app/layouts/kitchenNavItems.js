import { createElement } from "react";
import {
  CreditCard,
  Grid2X2,
  LayoutDashboard,
  Monitor,
  Package,
  PlusCircle,
  Settings,
  ShoppingBag,
  Table2,
  Users,
} from "lucide-react";

const icon = (Icon) => createElement(Icon, { className: "h-5 w-5" });

/**
 * Sanitized kitchen navigation. Only implemented, canonical routes appear here;
 * the shared Sidebar renders a single level of `subMenu`.
 */
export const kitchenNavItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/",
    icon: icon(LayoutDashboard),
  },
  {
    id: "kitchen-display",
    label: "Kitchen Display",
    path: "/kitchen-display",
    icon: icon(Monitor),
  },
  {
    id: "orders",
    label: "Orders",
    icon: icon(ShoppingBag),
    subMenu: [
      {
        id: "all-orders",
        label: "All Orders",
        path: "/orders/all-orders",
      },
      {
        id: "new-orders",
        label: "New Orders",
        path: "/orders/new-orders",
      },
      {
        id: "in-progress",
        label: "In Progress",
        path: "/orders/in-progress",
      },
      {
        id: "completed-orders",
        label: "Completed",
        path: "/orders/completed",
      },
      {
        id: "cancelled-orders",
        label: "Cancelled",
        path: "/orders/cancelled",
      },
    ],
  },
  {
    id: "tables",
    label: "Add Tables",
    path: "/add-tables",
    icon: icon(Table2),
  },
  {
    id: "add-menu",
    label: "Add Menu",
    path: "/add-menu",
    icon: icon(PlusCircle),
  },
  {
    id: "menu",
    label: "Menu Management",
    icon: icon(Grid2X2),
    subMenu: [
      {
        id: "manage-menu",
        label: "Manage Menu",
        path: "/menu/manage-menu",
      },
      { id: "categories", label: "Categories", path: "/menu/categories" },
      {
        id: "add-ons-modifiers",
        label: "Add-ons / Modifiers",
        path: "/menu/add-ons",
      },
      {
        id: "pricing-taxes",
        label: "Pricing & Taxes",
        path: "/menu/pricing-taxes",
      },
      {
        id: "menu-availability",
        label: "Menu Availability",
        path: "/menu/availability",
      },
      { id: "upselling", label: "Upselling", path: "/menu/upselling" },
    ],
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: icon(Package),
    subMenu: [
      {
        id: "stock-overview",
        label: "Stock Overview",
        path: "/inventory/stock-overview",
      },
      {
        id: "add-receive-stock",
        label: "Add / Receive Stock",
        path: "/inventory/add-stock",
      },
      {
        id: "stock-out-usage",
        label: "Stock Out / Usage",
        path: "/inventory/stock-out",
      },
      {
        id: "recipe-ingredients",
        label: "Recipe / Ingredients",
        path: "/inventory/recipe/add",
      },
      { id: "recipes", label: "Recipes", path: "/inventory/recipes" },
      {
        id: "low-stock-items",
        label: "Low Stock Items",
        path: "/inventory/low-stock-items",
      },
      {
        id: "wastage",
        label: "Wastage / Spoilage",
        path: "/inventory/wastage",
      },
      { id: "suppliers", label: "Suppliers", path: "/inventory/suppliers" },
      {
        id: "purchase-orders",
        label: "Purchase Orders",
        path: "/inventory/purchase-orders",
      },
      {
        id: "stock-adjustment",
        label: "Stock Adjustment",
        path: "/inventory/stock-adjustment",
      },
    ],
  },
  {
    id: "manage-staff",
    label: "Manage Staff",
    icon: icon(Users),
    subMenu: [
      {
        id: "staff-dashboard",
        label: "Dashboard",
        path: "/manage-staff/dashboard",
      },
      {
        id: "all-staff",
        label: "All Staff",
        path: "/manage-staff/staff-management/all-staff",
      },
      {
        id: "add-staff",
        label: "Add Staff",
        path: "/manage-staff/staff-management/add-staff",
      },
      {
        id: "departments",
        label: "Departments",
        path: "/manage-staff/staff-management/departments",
      },
      {
        id: "designations",
        label: "Designations",
        path: "/manage-staff/staff-management/designations",
      },
      {
        id: "attendance-history",
        label: "Attendance History",
        path: "/manage-staff/attendance/attendance-history",
      },
      {
        id: "attendance-devices",
        label: "Attendance Devices",
        path: "/manage-staff/attendance/attendance-devices",
      },
      {
        id: "leave-management",
        label: "Leave Management",
        path: "/manage-staff/leave-management",
      },
      {
        id: "shift-schedule",
        label: "Shift & Schedule",
        path: "/manage-staff/shift-schedule",
      },
      { id: "holidays", label: "Holidays", path: "/manage-staff/holidays" },
      {
        id: "face-recognition",
        label: "Face Recognition",
        path: "/manage-staff/face-recognition",
      },
      {
        id: "daily-report",
        label: "Daily Report",
        path: "/manage-staff/reports/daily-report",
      },
      {
        id: "monthly-reports",
        label: "Monthly Reports",
        path: "/manage-staff/reports/monthly-reports",
      },
      {
        id: "export-reports",
        label: "Export Reports",
        path: "/manage-staff/reports/export-reports",
      },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    icon: icon(CreditCard),
    subMenu: [
      { id: "new-bill", label: "New Bill", path: "/billing/new-bill" },
      { id: "all-bills", label: "All Bills", path: "/billing/all-bills" },
      {
        id: "room-charges",
        label: "Room Charges",
        path: "/billing/room-charges",
      },
      { id: "payments", label: "Payments", path: "/billing/payments" },
      { id: "refunds", label: "Refunds", path: "/billing/refunds" },
      { id: "kot-history", label: "KOT History", path: "/billing/kot-history" },
      {
        id: "tax-discounts",
        label: "Tax & Discounts",
        path: "/billing/tax-discounts",
      },
      {
        id: "billing-settings",
        label: "Billing Settings",
        path: "/billing/settings",
      },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    path: "/settings",
    icon: icon(Settings),
  },
];

export default kitchenNavItems;
