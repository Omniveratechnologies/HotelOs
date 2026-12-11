import { getHotelEntitlements } from "#/modules/subscriptions/services/entitlement.service.js";
import { ROLES } from "#/shared/constants/roles.js";

/**
 * When a property is expired, only the owner's billing/renewal surface stays
 * reachable. Route matching is deliberately narrow so no operational API can
 * accidentally inherit this exemption.
 */
function isBillingRenewalPath(req) {
  const path = (req.originalUrl || req.path || "").split("?")[0];
  return (
    path.startsWith("/api/v1/subscriptions/me") ||
    path.startsWith("/api/v1/auth/hotels") ||
    path.startsWith("/api/v1/auth/switch-hotel")
  );
}

function friendlyInactiveResponse(res, entitlements) {
  const owner = entitlements?.ownerContact || {};
  const contact = [owner.email, owner.phone].filter(Boolean).join(" or ");
  return res.status(403).json({
    code:
      entitlements?.status === "EXPIRED"
        ? "SUBSCRIPTION_EXPIRED"
        : "SUBSCRIPTION_INACTIVE",
    success: false,
    subscriptionStatus: entitlements?.status,
    daysRemaining: entitlements?.daysRemaining ?? null,
    graceEndsAt: entitlements?.graceEndsAt ?? null,
    ownerContact: owner,
    message:
      entitlements?.status === "EXPIRED"
        ? `This property's subscription has ended. Please contact the owner or manager${contact ? ` at ${contact}` : ""} to renew access. Property owners can sign in and renew instantly in Billing.`
        : entitlements?.status === "PENDING_PAYMENT"
          ? "Subscription payment is pending. Please complete checkout in Billing."
          : `Subscription is ${String(entitlements?.status || "inactive").toLowerCase()}. Please renew in Billing.`,
  });
}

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
        if (req.user.role === ROLES.SUB_ADMIN && isBillingRenewalPath(req)) {
          return next();
        }
        return friendlyInactiveResponse(res, entitlements);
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
        if (req.user.role === ROLES.SUB_ADMIN && isBillingRenewalPath(req)) {
          return next();
        }
        return friendlyInactiveResponse(res, entitlements);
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
 * Ensures the hotel's active plan includes at least one of `featureKeys`.
 */
export function requireAnyFeature(featureKeys) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role === ROLES.SUPER_ADMIN) {
        return next();
      }
      const entitlements = await loadEntitlements(req);
      if (!entitlements || !entitlements.isActive) {
        if (req.user.role === ROLES.SUB_ADMIN && isBillingRenewalPath(req)) {
          return next();
        }
        return friendlyInactiveResponse(res, entitlements);
      }
      if (!featureKeys.some((key) => entitlements.features.includes(key))) {
        return res.status(403).json({
          code: "PLAN_FEATURE_RESTRICTED",
          requiredFeature: featureKeys[0],
          currentPlan:
            entitlements.pmsPlan?.name ||
            entitlements.posPlan?.name ||
            "Current Plan",
          message: `This feature (${featureKeys.join(" or ")}) is not included in your current plan. Please upgrade in Billing.`,
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Blocks assigning a role that the hotel's plan does not include.
 * Used for RECEPTIONIST staff accounts; Kitchen remains allowed on POS plans.
 */
export function requireRoleFeature(featureKey, role) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role === ROLES.SUPER_ADMIN) return next();
      const body = req.validated?.body || req.body || {};
      if (body.role !== role) return next();
      const entitlements = await loadEntitlements(req);
      if (!entitlements?.features?.includes(featureKey)) {
        return res.status(403).json({
          code: "PLAN_FEATURE_RESTRICTED",
          success: false,
          requiredFeature: featureKey,
          message: `${role.toLowerCase()} accounts are not included in your current plan. Upgrade in Billing to add them.`,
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
