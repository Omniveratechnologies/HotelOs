/**
 * Canonical feature keys used by every plan gate (backend middleware and
 * frontend navigation) and by the Super-Admin plan editor.
 *
 * These values are literally matched by requireFeature("..."), so anything
 * outside this list is inert and must never be persisted on a plan.
 */
export const PLAN_FEATURES = {
  RESERVATIONS: "reservations",
  CHECKIN_OUT: "checkin_out",
  ROOM_MANAGEMENT: "room_management",
  GUEST_CRM: "guest_crm",
  PMS_BILLING: "pms_billing",
  BASIC_REPORTS: "basic_reports",
  HOUSEKEEPING: "housekeeping",
  POS_INTEGRATION: "pos_integration",
  POS_ACCESS: "pos_access",
  CHANNEL_MANAGER: "channel_manager",
  ADVANCED_REPORTS: "advanced_reports",
  RBAC_MULTI_USER: "rbac_multi_user",
  MULTI_PROPERTY: "multi_property",
  REVENUE_YIELD: "revenue_yield",
  CUSTOM_INTEGRATIONS: "custom_integrations",
  DEDICATED_ACCOUNT_MANAGER: "dedicated_account_manager",
  PRIORITY_SLA: "priority_sla",
  POS_BILLING_ORDERS: "pos_billing_orders",
  MENU_MANAGEMENT: "menu_management",
  TABLE_KOT: "table_kot",
  INVENTORY: "inventory",
  ONLINE_ORDERING: "online_ordering",
  PAYMENT_INTEGRATIONS: "payment_integrations",
  STAFF_MANAGEMENT: "staff_management",
  RECEPTIONIST_ACCESS: "receptionist_access",
};

export const FEATURE_KEYS = Object.values(PLAN_FEATURES);

/** Grouped, human-readable catalog shared by validation and the admin UI. */
export const FEATURE_CATALOG = [
  {
    id: "pms-essentials",
    label: "PMS Essentials",
    description: "Core hotel operations included in Starter and above.",
    features: [
      {
        key: PLAN_FEATURES.RESERVATIONS,
        label: "Reservations",
        description: "Create and manage bookings and reservations.",
      },
      {
        key: PLAN_FEATURES.CHECKIN_OUT,
        label: "Check-in / Check-out",
        description: "Guest arrival and departure workflows.",
      },
      {
        key: PLAN_FEATURES.ROOM_MANAGEMENT,
        label: "Room Management",
        description: "Rooms, room types and availability.",
      },
      {
        key: PLAN_FEATURES.GUEST_CRM,
        label: "Guest CRM",
        description: "Guest profiles and stay history.",
      },
      {
        key: PLAN_FEATURES.PMS_BILLING,
        label: "PMS Billing",
        description: "Folios, charges and hotel invoices.",
      },
      {
        key: PLAN_FEATURES.BASIC_REPORTS,
        label: "Basic Reports",
        description: "Standard operational reports.",
      },
      {
        key: PLAN_FEATURES.RECEPTIONIST_ACCESS,
        label: "Receptionist Access",
        description: "Front desk team and the receptionist app.",
      },
    ],
  },
  {
    id: "pms-advanced",
    label: "PMS Advanced",
    description:
      "Housekeeping, OTA sync and advanced reporting for growing hotels.",
    features: [
      {
        key: PLAN_FEATURES.HOUSEKEEPING,
        label: "Housekeeping",
        description: "Housekeeping tasks and room status.",
      },
      {
        key: PLAN_FEATURES.POS_INTEGRATION,
        label: "POS Integration",
        description: "Link restaurant POS with the hotel.",
      },
      {
        key: PLAN_FEATURES.CHANNEL_MANAGER,
        label: "Channel Manager",
        description: "OTA rate and inventory sync (Aiosell).",
      },
      {
        key: PLAN_FEATURES.ADVANCED_REPORTS,
        label: "Advanced Reports",
        description: "Analytics dashboards and BI reports.",
      },
      {
        key: PLAN_FEATURES.RBAC_MULTI_USER,
        label: "Role-based Users",
        description: "Multi-user access with defined roles.",
      },
      {
        key: PLAN_FEATURES.STAFF_MANAGEMENT,
        label: "Staff Management",
        description: "Create and manage staff accounts.",
      },
    ],
  },
  {
    id: "enterprise",
    label: "Enterprise",
    description: "Multi-property, revenue management and premium support.",
    features: [
      {
        key: PLAN_FEATURES.MULTI_PROPERTY,
        label: "Multi-property",
        description: "Manage several properties under one owner.",
      },
      {
        key: PLAN_FEATURES.REVENUE_YIELD,
        label: "Revenue & Yield",
        description: "Yield insights and rate recommendations.",
      },
      {
        key: PLAN_FEATURES.CUSTOM_INTEGRATIONS,
        label: "Custom Integrations",
        description: "POS, ERP and bespoke integrations.",
      },
      {
        key: PLAN_FEATURES.DEDICATED_ACCOUNT_MANAGER,
        label: "Dedicated Manager",
        description: "Named account manager for the account.",
      },
      {
        key: PLAN_FEATURES.PRIORITY_SLA,
        label: "Priority Support",
        description: "SLA-backed priority support.",
      },
    ],
  },
  {
    id: "pos-restaurant",
    label: "POS & Restaurant",
    description: "Restaurant ordering, kitchen and online payment features.",
    features: [
      {
        key: PLAN_FEATURES.POS_ACCESS,
        label: "POS Access",
        description: "Restaurant/POS module and outlets.",
      },
      {
        key: PLAN_FEATURES.POS_BILLING_ORDERS,
        label: "POS Billing & Orders",
        description: "Dine-in, takeaway and delivery orders.",
      },
      {
        key: PLAN_FEATURES.MENU_MANAGEMENT,
        label: "Menu Management",
        description: "Dishes, categories and pricing.",
      },
      {
        key: PLAN_FEATURES.TABLE_KOT,
        label: "Tables & KOT",
        description: "Table management and kitchen tickets.",
      },
      {
        key: PLAN_FEATURES.INVENTORY,
        label: "Inventory",
        description: "Stock and inventory tracking.",
      },
      {
        key: PLAN_FEATURES.ONLINE_ORDERING,
        label: "Online Ordering",
        description: "Guest and table online orders.",
      },
      {
        key: PLAN_FEATURES.PAYMENT_INTEGRATIONS,
        label: "Payment Integrations",
        description: "Per-hotel Cashfree/Razorpay checkout.",
      },
    ],
  },
];

export const FEATURE_LABELS = Object.fromEntries(
  FEATURE_CATALOG.flatMap((group) =>
    group.features.map((f) => [f.key, f.label]),
  ),
);
