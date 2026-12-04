import { getHotelEntitlements } from "#/modules/subscriptions/services/entitlement.service.js";
import { ROLES } from "#/shared/constants/roles.js";

/**
 * Resolve entitlements for the current request's hotel and attach to req.entitlements.
 */
async function loadEntitlements(req) {
  if (req.entitlements) return req.entitlements;
  // Staff/JWT sessions use req.user; guest & table QR sessions use req.session.
  const hotelId = req.user?.hotelId || req.session?.hotelId;
  if (!hotelId) return null;
  req.entitlements = await getHotelEntitlements(hotelId);
  return req.entitlements;
}

/**
 * Ensures the user's hotel has an active (or trial) subscription.
 * SUPER_ADMIN bypasses tenant subscription checks.
 */
export function requireActiveSubscription() {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role === ROLES.SUPER_ADMIN) {
        return next();
      }
      const entitlements = await loadEntitlements(req);
      if (!entitlements) {
        return res.status(403).json({
          code: "SUBSCRIPTION_NOT_FOUND",
          message: "No active property subscription found.",
        });
      }
      if (!entitlements.isActive) {
        return res.status(403).json({
          code: "SUBSCRIPTION_INACTIVE",
          subscriptionStatus: entitlements.status,
          message:
            entitlements.status === "PENDING_PAYMENT"
              ? "Subscription payment is pending. Please complete checkout in Billing."
              : `Subscription is ${entitlements.status.toLowerCase()}. Please renew in Billing.`,
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Ensures the hotel's active plan includes `featureKey`.
 */
export function requireFeature(featureKey) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role === ROLES.SUPER_ADMIN) {
        return next();
      }
      const entitlements = await loadEntitlements(req);
      if (!entitlements || !entitlements.isActive) {
        return res.status(403).json({
          code: "SUBSCRIPTION_INACTIVE",
          message: "Active subscription required to access this feature.",
        });
      }
      if (!entitlements.features.includes(featureKey)) {
        return res.status(403).json({
          code: "PLAN_FEATURE_RESTRICTED",
          requiredFeature: featureKey,
          currentPlan:
            entitlements.pmsPlan?.name ||
            entitlements.posPlan?.name ||
            "Current Plan",
          message: `This feature (${featureKey}) is not included in your current plan. Please upgrade in Billing.`,
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Enforces plan resource limits ("rooms" | "outlets" | "users").
 */
export function checkResourceLimit(resourceType) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role === ROLES.SUPER_ADMIN) {
        return next();
      }
      const entitlements = await loadEntitlements(req);
      if (!entitlements || !entitlements.isActive) {
        return res.status(403).json({
          code: "SUBSCRIPTION_INACTIVE",
          message: "Active subscription required.",
        });
      }

      const map = {
        rooms: { limitKey: "maxRooms", usageKey: "rooms", label: "rooms" },
        outlets: {
          limitKey: "maxOutlets",
          usageKey: "outlets",
          label: "outlets",
        },
        users: { limitKey: "maxUsers", usageKey: "users", label: "users" },
        properties: {
          limitKey: "maxProperties",
          usageKey: "properties",
          label: "properties",
        },
      };
      const cfg = map[resourceType];
      if (!cfg) return next();

      const maxAllowed = entitlements.limits?.[cfg.limitKey];
      const currentCount = entitlements.usage?.[cfg.usageKey] ?? 0;

      if (
        maxAllowed !== null &&
        maxAllowed !== undefined &&
        currentCount >= maxAllowed
      ) {
        return res.status(403).json({
          code: "PLAN_LIMIT_REACHED",
          resource: resourceType,
          currentCount,
          maxAllowed,
          currentPlan:
            entitlements.pmsPlan?.name ||
            entitlements.posPlan?.name ||
            "Current Plan",
          message: `Plan limit reached: ${currentCount}/${maxAllowed} ${cfg.label} used. Upgrade your plan in Billing to add more.`,
        });
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
