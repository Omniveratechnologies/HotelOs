import SubscriptionPlan from "../models/SubscriptionPlan.js";
import HotelSubscription from "../models/HotelSubscription.js";
import Hotel from "#/modules/hotels/models/Hotel.js";
import Outlet from "#/modules/outlets/models/Outlet.js";
import logger from "#/utils/logger.js";
import { PLAN_FEATURES } from "../constants/planFeatures.js";

export { PLAN_FEATURES };

const DEFAULT_PLAN_DEFINITIONS = [
  {
    code: "HOTELOS_PMS_STARTER",
    name: "HotelOS PMS – Starter",
    family: "HOTELOS",
    businessType: "HOTEL",
    pricingModel: "FIXED",
    monthlyPrice: 4999,
    annualDiscountPercent: 20,
    isPerOutlet: false,
    devicesIncluded: false,
    deviceComponents: [],
    limits: {
      maxRooms: 25,
      maxOutlets: 0,
      maxUsers: 5,
      maxProperties: 1,
    },
    features: [
      PLAN_FEATURES.RESERVATIONS,
      PLAN_FEATURES.CHECKIN_OUT,
      PLAN_FEATURES.ROOM_MANAGEMENT,
      PLAN_FEATURES.GUEST_CRM,
      PLAN_FEATURES.PMS_BILLING,
      PLAN_FEATURES.BASIC_REPORTS,
      PLAN_FEATURES.RECEPTIONIST_ACCESS,
    ],
    includedHighlights: [
      "Reservations & Booking Management",
      "Check-in / Check-out Management",
      "Room & Rate Management",
      "Guest Database (CRM)",
      "Billing & Invoicing (PMS)",
      "Basic Reports",
    ],
    suitableFor: "Small hotels, homestays and boutique stays (up to 25 rooms).",
    recommendedFor:
      "Small hotels looking for an affordable hotel management solution with essential operational features.",
    badge: "",
    isActive: true,
    isPublic: true,
    sortOrder: 1,
  },
  {
    code: "HOTELOS_PMS_GROWTH",
    name: "HotelOS PMS – Growth",
    family: "HOTELOS",
    businessType: "HOTEL",
    pricingModel: "FIXED",
    monthlyPrice: 7999,
    annualDiscountPercent: 20,
    isPerOutlet: false,
    devicesIncluded: false,
    deviceComponents: [],
    limits: {
      maxRooms: 100,
      maxOutlets: 1,
      maxUsers: 25,
      maxProperties: 1,
    },
    features: [
      PLAN_FEATURES.RESERVATIONS,
      PLAN_FEATURES.CHECKIN_OUT,
      PLAN_FEATURES.ROOM_MANAGEMENT,
      PLAN_FEATURES.GUEST_CRM,
      PLAN_FEATURES.PMS_BILLING,
      PLAN_FEATURES.BASIC_REPORTS,
      PLAN_FEATURES.HOUSEKEEPING,
      PLAN_FEATURES.POS_INTEGRATION,
      PLAN_FEATURES.POS_ACCESS,
      PLAN_FEATURES.CHANNEL_MANAGER,
      PLAN_FEATURES.ADVANCED_REPORTS,
      PLAN_FEATURES.RBAC_MULTI_USER,
      PLAN_FEATURES.STAFF_MANAGEMENT,
      PLAN_FEATURES.RECEPTIONIST_ACCESS,
    ],
    includedHighlights: [
      "All Starter Plan Features",
      "Housekeeping & Maintenance",
      "POS / Restaurant Integration",
      "Channel Manager (OTA Sync)",
      "Advanced Reports & Analytics",
      "Multi-user Access (Role-based)",
    ],
    suitableFor:
      "Growing hotels, multi-property operators and hotels requiring restaurant integration (up to 100 rooms).",
    recommendedFor:
      "Hotels expanding their operations and requiring advanced reporting, housekeeping and integration capabilities.",
    badge: "Most Popular",
    isActive: true,
    isPublic: true,
    sortOrder: 2,
  },
  {
    code: "HOTELOS_PMS_ENTERPRISE",
    name: "HotelOS PMS – Enterprise",
    family: "HOTELOS",
    businessType: "HOTEL",
    pricingModel: "FIXED",
    monthlyPrice: 14999,
    annualDiscountPercent: 20,
    isPerOutlet: false,
    devicesIncluded: false,
    deviceComponents: [],
    limits: {
      maxRooms: null,
      maxOutlets: null,
      maxUsers: null,
      maxProperties: null,
    },
    features: [
      PLAN_FEATURES.RESERVATIONS,
      PLAN_FEATURES.CHECKIN_OUT,
      PLAN_FEATURES.ROOM_MANAGEMENT,
      PLAN_FEATURES.GUEST_CRM,
      PLAN_FEATURES.PMS_BILLING,
      PLAN_FEATURES.BASIC_REPORTS,
      PLAN_FEATURES.HOUSEKEEPING,
      PLAN_FEATURES.POS_INTEGRATION,
      PLAN_FEATURES.POS_ACCESS,
      PLAN_FEATURES.CHANNEL_MANAGER,
      PLAN_FEATURES.ADVANCED_REPORTS,
      PLAN_FEATURES.RBAC_MULTI_USER,
      PLAN_FEATURES.MULTI_PROPERTY,
      PLAN_FEATURES.REVENUE_YIELD,
      PLAN_FEATURES.CUSTOM_INTEGRATIONS,
      PLAN_FEATURES.DEDICATED_ACCOUNT_MANAGER,
      PLAN_FEATURES.PRIORITY_SLA,
      PLAN_FEATURES.STAFF_MANAGEMENT,
      PLAN_FEATURES.RECEPTIONIST_ACCESS,
    ],
    includedHighlights: [
      "All Growth Plan Features",
      "Unlimited Rooms",
      "Multi-Property Management",
      "Advanced Revenue & Yield Management",
      "Custom Integrations (POS, ERP, etc.)",
      "Dedicated Account Manager",
      "Priority Support (SLA)",
    ],
    suitableFor:
      "Large hotels, hotel groups and businesses with custom requirements.",
    recommendedFor:
      "Large-scale hotel operations, multiple properties and businesses requiring advanced customization.",
    badge: "Unlimited",
    isActive: true,
    isPublic: true,
    sortOrder: 3,
  },
  {
    code: "HOTELOS_POS",
    name: "HotelOS POS",
    family: "HOTELOS",
    businessType: "RESTAURANT",
    pricingModel: "FIXED",
    monthlyPrice: 2999,
    annualDiscountPercent: 0,
    isPerOutlet: true,
    devicesIncluded: false,
    deviceComponents: [],
    limits: {
      maxRooms: 0,
      maxOutlets: 1,
      maxUsers: 15,
      maxProperties: 1,
    },
    features: [
      PLAN_FEATURES.POS_ACCESS,
      PLAN_FEATURES.POS_BILLING_ORDERS,
      PLAN_FEATURES.MENU_MANAGEMENT,
      PLAN_FEATURES.TABLE_KOT,
      PLAN_FEATURES.BASIC_REPORTS,
      PLAN_FEATURES.ADVANCED_REPORTS,
      PLAN_FEATURES.ONLINE_ORDERING,
      PLAN_FEATURES.PAYMENT_INTEGRATIONS,
      PLAN_FEATURES.STAFF_MANAGEMENT,
      PLAN_FEATURES.RBAC_MULTI_USER,
    ],
    includedHighlights: [
      "Billing & Orders (Dine-in, Takeaway, Delivery)",
      "Menu Management",
      "Table Management & KOT",
      "Reports & Analytics",
      "Online Ordering & Payment Integrations",
      "Staff Management & 24/7 Support",
    ],
    suitableFor: "Restaurants, cafés and food-service businesses (per outlet).",
    recommendedFor:
      "Restaurants looking for a complete software-based POS solution using their existing compatible equipment.",
    badge: "Per Outlet",
    isActive: true,
    isPublic: true,
    sortOrder: 4,
  },
  {
    code: "NEXUS_PMS",
    name: "Nexus PMS",
    family: "NEXUS",
    businessType: "HOTEL",
    pricingModel: "CUSTOM",
    monthlyPrice: 0,
    annualDiscountPercent: 0,
    isPerOutlet: false,
    devicesIncluded: true,
    deviceComponents: [
      "Front Desk Computer / Workstation",
      "Monitor",
      "Compatible Printers",
      "Housekeeping Tablets (as agreed)",
      "Network Equipment",
    ],
    limits: {
      maxRooms: null,
      maxOutlets: null,
      maxUsers: null,
      maxProperties: null,
    },
    features: Object.values(PLAN_FEATURES),
    includedHighlights: [
      "Customized Hotel PMS Solution",
      "Agreed Hotel Device Package",
      "Customized Integrations",
      "Business-specific Configuration",
      "Dedicated Onboarding & Support",
    ],
    suitableFor:
      "Growing hotels, large hotels, and businesses requiring integrated hardware and software.",
    recommendedFor:
      "Hotels that want a complete hardware-and-software hotel management solution.",
    badge: "With Devices",
    isActive: true,
    isPublic: true,
    sortOrder: 5,
  },
  {
    code: "NEXUS_POS",
    name: "Nexus POS",
    family: "NEXUS",
    businessType: "RESTAURANT",
    pricingModel: "CUSTOM",
    monthlyPrice: 0,
    annualDiscountPercent: 0,
    isPerOutlet: false,
    devicesIncluded: true,
    deviceComponents: [
      "POS Terminal / Touchscreen",
      "Receipt Printer",
      "Kitchen Printer or KDS",
      "Cash Drawer",
      "Network Equipment",
    ],
    limits: {
      maxRooms: 0,
      maxOutlets: null,
      maxUsers: null,
      maxProperties: null,
    },
    features: [
      PLAN_FEATURES.POS_ACCESS,
      PLAN_FEATURES.POS_BILLING_ORDERS,
      PLAN_FEATURES.MENU_MANAGEMENT,
      PLAN_FEATURES.TABLE_KOT,
      PLAN_FEATURES.INVENTORY,
      PLAN_FEATURES.GUEST_CRM,
      PLAN_FEATURES.BASIC_REPORTS,
      PLAN_FEATURES.ADVANCED_REPORTS,
      PLAN_FEATURES.ONLINE_ORDERING,
      PLAN_FEATURES.PAYMENT_INTEGRATIONS,
      PLAN_FEATURES.STAFF_MANAGEMENT,
      PLAN_FEATURES.RBAC_MULTI_USER,
      PLAN_FEATURES.CUSTOM_INTEGRATIONS,
      PLAN_FEATURES.DEDICATED_ACCOUNT_MANAGER,
      PLAN_FEATURES.PRIORITY_SLA,
      // Nexus includes the full front-desk/guest experience alongside POS.
      PLAN_FEATURES.RESERVATIONS,
      PLAN_FEATURES.CHECKIN_OUT,
      PLAN_FEATURES.ROOM_MANAGEMENT,
      PLAN_FEATURES.PMS_BILLING,
      PLAN_FEATURES.RECEPTIONIST_ACCESS,
    ],
    includedHighlights: [
      "Customized Restaurant POS Solution",
      "Agreed POS Device Package",
      "Customized Integrations",
      "Business-specific Configuration",
      "Dedicated Onboarding & Support",
    ],
    suitableFor:
      "Modern restaurants, multi-outlet restaurants, and businesses requiring integrated hardware & software.",
    recommendedFor:
      "Restaurants looking for a complete POS setup with both software and hardware.",
    badge: "With Devices",
    isActive: true,
    isPublic: true,
    sortOrder: 6,
  },
];

export const DEFAULT_SUBSCRIPTION_PLANS = DEFAULT_PLAN_DEFINITIONS.map(
  (plan) => ({
    ...plan,
    graceDays: plan.family === "HOTELOS" ? 7 : 0,
  }),
);

/**
 * Idempotently seed canonical plans if they don't exist yet.
 * Existing Super-Admin-edited plans are preserved.
 */
export async function seedDefaultSubscriptionPlans() {
  await Promise.all(
    DEFAULT_SUBSCRIPTION_PLANS.map((plan) =>
      SubscriptionPlan.updateOne(
        { code: plan.code },
        { $setOnInsert: plan },
        { upsert: true },
      ),
    ),
  );

  // Backfill any pre-existing hotels that don't yet have a HotelSubscription or default Outlet
  const hotels = await Hotel.find(
    {},
    "_id status planCode subscriptionStartDate subscriptionEndDate",
  ).lean();
  const existingSubs = await HotelSubscription.find({}, "hotelId").lean();
  const subHotelIds = new Set(existingSubs.map((s) => String(s.hotelId)));

  const missingHotels = hotels.filter((h) => !subHotelIds.has(String(h._id)));
  if (missingHotels.length > 0) {
    const now = new Date();
    const defaultEnd = new Date(now);
    defaultEnd.setFullYear(defaultEnd.getFullYear() + 1);

    await Promise.all(
      missingHotels.map(async (h) => {
        const storedCode = h.planCode ? String(h.planCode).toUpperCase() : null;
        const posPlanCode =
          storedCode === "HOTELOS_POS" || storedCode === "NEXUS_POS"
            ? storedCode
            : null;
        const pmsPlanCode = posPlanCode
          ? null
          : storedCode?.startsWith("HOTELOS_PMS") || storedCode === "NEXUS_PMS"
            ? storedCode
            : "HOTELOS_PMS_GROWTH";
        await HotelSubscription.create({
          hotelId: h._id,
          pmsPlanCode,
          posPlanCode,
          posOutletCount: posPlanCode ? 1 : 0,
          billingCycle: "MONTHLY",
          status: h.status === "ACTIVE" ? "ACTIVE" : "SUSPENDED",
          activationMode: "DIRECT_ADMIN",
          startDate: h.subscriptionStartDate || now,
          endDate: h.subscriptionEndDate || defaultEnd,
        });
        await Hotel.updateOne(
          { _id: h._id, planCode: null },
          { $set: { planCode: pmsPlanCode } },
        );
        if (posPlanCode) {
          await Outlet.updateOne(
            { hotelId: h._id, code: "MAIN" },
            {
              $setOnInsert: {
                hotelId: h._id,
                name: "Main Restaurant",
                code: "MAIN",
                type: "RESTAURANT",
                isActive: true,
              },
            },
            { upsert: true },
          );
        }
      }),
    );
    logger.info(
      { count: missingHotels.length },
      "Backfilled HotelSubscriptions for existing hotels",
    );
  }

  // Feature-key backfill: drop any legacy/non-canonical keys from persisted
  // plans so the new backend and frontend gates (which match literal keys)
  // cannot be bypassed or silently mis-evaluated.
  const canonical = new Set(Object.values(PLAN_FEATURES));
  const storedPlans = await SubscriptionPlan.find({}, "code features").lean();
  await Promise.all(
    storedPlans
      .filter(
        (plan) =>
          Array.isArray(plan.features) &&
          plan.features.some((key) => !canonical.has(key)),
      )
      .map(async (plan) => {
        const cleaned = plan.features.filter((key) => canonical.has(key));
        await SubscriptionPlan.updateOne(
          { _id: plan._id },
          { $set: { features: cleaned } },
        );
        logger.warn(
          {
            code: plan.code,
            removed: plan.features.filter((key) => !canonical.has(key)),
          },
          "Removed non-canonical feature keys from plan",
        );
      }),
  );

  logger.info("Subscription plans verified/seeded");
}
