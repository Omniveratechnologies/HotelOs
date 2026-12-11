import Hotel from "#/modules/hotels/models/Hotel.js";
import Room from "#/modules/rooms/models/Room.js";
import User from "#/modules/users/models/User.js";
import Outlet from "#/modules/outlets/models/Outlet.js";
import HotelSubscription from "../models/HotelSubscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import SubscriptionOffer from "../models/SubscriptionOffer.js";
import { ROLES } from "#/shared/constants/roles.js";

function mergeLimit(a, b) {
  if (a === null || b === null) return null; // null = unlimited
  const numA = typeof a === "number" ? a : 0;
  const numB = typeof b === "number" ? b : 0;
  return Math.max(numA, numB);
}

/**
 * Reject unknown or inactive plan codes instead of silently issuing a tenant
 * with zero features and zero limits (which locks them out of every route).
 */
export async function validatePlanCodes({ pmsPlanCode, posPlanCode }) {
  const codes = [
    ...new Set(
      [pmsPlanCode, posPlanCode]
        .filter(Boolean)
        .map((c) => String(c).toUpperCase()),
    ),
  ];
  if (!codes.length) return;
  const found = await SubscriptionPlan.find({ code: { $in: codes } })
    .select("code isActive")
    .lean();
  const byCode = new Map(found.map((p) => [p.code, p]));
  for (const code of codes) {
    const plan = byCode.get(code);
    if (!plan) {
      const err = new Error(`Unknown plan code: ${code}`);
      err.statusCode = 400;
      throw err;
    }
    if (!plan.isActive) {
      const err = new Error(`Plan ${code} is inactive and cannot be assigned`);
      err.statusCode = 400;
      throw err;
    }
  }
}

/**
 * Compute pricing breakdown for a plan combination + billingCycle + optional offer.
 */
export async function calculateSubscriptionQuote({
  pmsPlanCode,
  posPlanCode,
  posOutletCount = 0,
  billingCycle = "MONTHLY",
  offerCode = null,
  customPricing = null,
  creditAmount = 0,
  hotelId = null,
}) {
  const lineItems = [];
  let subtotal = 0;

  const pmsPlan = pmsPlanCode
    ? await SubscriptionPlan.findOne({ code: pmsPlanCode.toUpperCase() }).lean()
    : null;
  const posPlan = posPlanCode
    ? await SubscriptionPlan.findOne({ code: posPlanCode.toUpperCase() }).lean()
    : null;

  if (pmsPlanCode && !pmsPlan) {
    const err = new Error(`Unknown PMS plan: ${pmsPlanCode}`);
    err.statusCode = 400;
    throw err;
  }
  if (posPlanCode && !posPlan) {
    const err = new Error(`Unknown POS plan: ${posPlanCode}`);
    err.statusCode = 400;
    throw err;
  }

  const isCustomNexus =
    pmsPlan?.pricingModel === "CUSTOM" ||
    posPlan?.pricingModel === "CUSTOM" ||
    billingCycle === "CUSTOM";

  if (isCustomNexus && !customPricing) {
    const err = new Error(
      "Custom-priced plans require an agreed amount and device/package details",
    );
    err.statusCode = 400;
    throw err;
  }

  if (isCustomNexus && customPricing) {
    const amount =
      billingCycle === "ANNUAL"
        ? Number(customPricing.agreedAnnualAmount || 0)
        : Number(customPricing.agreedMonthlyAmount || 0);
    const setupFee = Number(customPricing.setupFee || 0);
    if (amount > 0) {
      lineItems.push({
        description: `${[pmsPlan?.name, posPlan?.name].filter(Boolean).join(" + ")} (${billingCycle})`,
        planCode: pmsPlan?.code || posPlan?.code || "NEXUS",
        quantity: 1,
        unitPrice: amount,
        amount,
      });
      subtotal += amount;
    }
    if (setupFee > 0) {
      lineItems.push({
        description: "Hardware / Onboarding Setup Fee",
        planCode: "SETUP",
        quantity: 1,
        unitPrice: setupFee,
        amount: setupFee,
      });
      subtotal += setupFee;
    }
  } else {
    if (pmsPlan && pmsPlan.pricingModel === "FIXED") {
      if (billingCycle === "ANNUAL") {
        const discountMultiplier =
          1 - Number(pmsPlan.annualDiscountPercent || 0) / 100;
        const annualAmount = Number(
          (pmsPlan.monthlyPrice * 12 * discountMultiplier).toFixed(2),
        );
        lineItems.push({
          description: `${pmsPlan.name} (Annual - ${pmsPlan.annualDiscountPercent}% off)`,
          planCode: pmsPlan.code,
          quantity: 1,
          unitPrice: annualAmount,
          amount: annualAmount,
        });
        subtotal += annualAmount;
      } else {
        lineItems.push({
          description: `${pmsPlan.name} (Monthly)`,
          planCode: pmsPlan.code,
          quantity: 1,
          unitPrice: pmsPlan.monthlyPrice,
          amount: pmsPlan.monthlyPrice,
        });
        subtotal += pmsPlan.monthlyPrice;
      }
    }

    if (posPlan && posPlan.pricingModel === "FIXED") {
      const outlets = Math.max(1, Number(posOutletCount || 1));
      if (billingCycle === "ANNUAL") {
        const discountMultiplier =
          1 - Number(posPlan.annualDiscountPercent || 0) / 100;
        const unitAnnual = Number(
          (posPlan.monthlyPrice * 12 * discountMultiplier).toFixed(2),
        );
        const posAmount = Number((unitAnnual * outlets).toFixed(2));
        lineItems.push({
          description: `${posPlan.name} × ${outlets} Outlet(s) (Annual${posPlan.annualDiscountPercent ? ` - ${posPlan.annualDiscountPercent}% off` : ""})`,
          planCode: posPlan.code,
          quantity: outlets,
          unitPrice: unitAnnual,
          amount: posAmount,
        });
        subtotal += posAmount;
      } else {
        const posAmount = Number((posPlan.monthlyPrice * outlets).toFixed(2));
        lineItems.push({
          description: `${posPlan.name} × ${outlets} Outlet(s) (Monthly)`,
          planCode: posPlan.code,
          quantity: outlets,
          unitPrice: posPlan.monthlyPrice,
          amount: posAmount,
        });
        subtotal += posAmount;
      }
    }
  }

  const appliedCredit = Math.min(Number(creditAmount || 0), subtotal);
  if (appliedCredit > 0) {
    lineItems.push({
      description: "Credit for unused current period (Upgrade)",
      planCode: "CREDIT",
      quantity: 1,
      unitPrice: -appliedCredit,
      amount: -appliedCredit,
    });
    subtotal = Number((subtotal - appliedCredit).toFixed(2));
  }

  let discountAmount = 0;
  let appliedOffer = null;
  if (offerCode) {
    const now = new Date();
    const offer = await SubscriptionOffer.findOne({
      code: String(offerCode).trim().toUpperCase(),
      isActive: true,
    }).lean();

    if (!offer) {
      const err = new Error("Invalid or inactive promo/offer code");
      err.statusCode = 400;
      throw err;
    }
    if (offer.validFrom && new Date(offer.validFrom) > now) {
      const err = new Error("This offer is not active yet");
      err.statusCode = 400;
      throw err;
    }
    if (offer.validUntil && new Date(offer.validUntil) < now) {
      const err = new Error("This offer has expired");
      err.statusCode = 400;
      throw err;
    }
    if (
      offer.maxRedemptions !== null &&
      offer.usedCount >= offer.maxRedemptions
    ) {
      const err = new Error("Offer redemption limit reached");
      err.statusCode = 400;
      throw err;
    }
    if (
      Array.isArray(offer.applicablePlanCodes) &&
      offer.applicablePlanCodes.length > 0
    ) {
      const selectedCodes = [pmsPlan?.code, posPlan?.code].filter(Boolean);
      const matches = selectedCodes.some((c) =>
        offer.applicablePlanCodes.includes(c),
      );
      if (!matches) {
        const err = new Error("Offer is not applicable to the selected plan");
        err.statusCode = 400;
        throw err;
      }
    }

    if (
      offer.discountType === "PERCENT" &&
      (Number(offer.discountValue) < 0 || Number(offer.discountValue) > 100)
    ) {
      const err = new Error("Percentage offers must be between 0 and 100");
      err.statusCode = 400;
      throw err;
    }

    if (offer.discountType === "PERCENT") {
      discountAmount = Number(
        ((subtotal * Number(offer.discountValue)) / 100).toFixed(2),
      );
    } else {
      discountAmount = Math.min(subtotal, Number(offer.discountValue));
    }
    appliedOffer = offer;
  }

  const taxableAmount = Math.max(
    0,
    Number((subtotal - discountAmount).toFixed(2)),
  );
  // Use the hotel's configured tax percent instead of a hardcoded 18%.
  let gstPercent = 18;
  if (hotelId) {
    const Hotel = (await import("#/modules/hotels/models/Hotel.js")).default;
    const hotel = await Hotel.findById(hotelId).select("taxPercent").lean();
    if (hotel && Number.isFinite(Number(hotel.taxPercent))) {
      gstPercent = Number(hotel.taxPercent);
    }
  }
  const gstAmount = Number(((taxableAmount * gstPercent) / 100).toFixed(2));
  const totalAmount = Number((taxableAmount + gstAmount).toFixed(2));

  return {
    pmsPlan,
    posPlan,
    lineItems,
    subtotal: Number(subtotal.toFixed(2)),
    creditAmount: appliedCredit,
    discountAmount,
    offerCode: appliedOffer?.code || null,
    gstPercent,
    gstAmount,
    totalAmount,
  };
}

/**
 * Resolve effective entitlements, feature flags, limits, and live resource usage for a hotel.
 */
export async function getHotelEntitlements(hotelId) {
  if (!hotelId) return null;

  const [hotel, sub] = await Promise.all([
    Hotel.findById(hotelId).lean(),
    HotelSubscription.findOne({ hotelId }).lean(),
  ]);

  if (!hotel) return null;

  const [
    pmsPlan,
    posPlan,
    roomsUsed,
    outletsUsed,
    usersUsed,
    propertiesUsed,
    owner,
  ] = await Promise.all([
    sub?.pmsPlanCode
      ? SubscriptionPlan.findOne({ code: sub.pmsPlanCode }).lean()
      : null,
    sub?.posPlanCode
      ? SubscriptionPlan.findOne({ code: sub.posPlanCode }).lean()
      : null,
    Room.countDocuments({ hotelId }),
    // Count every outlet, including deactivated ones: otherwise hotels can
    // bypass maxOutlets by creating inactive outlets and reactivating later.
    Outlet.countDocuments({ hotelId }),
    User.countDocuments({
      hotelId,
      isDeleted: { $ne: true },
      role: { $in: [ROLES.SUB_ADMIN, ROLES.RECEPTIONIST, ROLES.KITCHEN] },
    }),
    hotel.ownerKey ? Hotel.countDocuments({ ownerKey: hotel.ownerKey }) : 1,
    User.findOne({
      role: ROLES.SUB_ADMIN,
      isActive: true,
      isDeleted: { $ne: true },
      $or: [
        { hotelId },
        ...(hotel.ownerKey ? [{ ownerKey: hotel.ownerKey }] : []),
      ],
    })
      .select("name email phone")
      .lean(),
  ]);

  const now = new Date();
  const endDate = sub?.endDate || hotel.subscriptionEndDate || null;
  let effectiveStatus =
    sub?.status || (hotel.status === "ACTIVE" ? "ACTIVE" : "SUSPENDED");

  const graceDays = Math.max(
    0,
    Number(pmsPlan?.graceDays ?? posPlan?.graceDays ?? 0),
  );
  let graceEndsAt = null;
  if (endDate) {
    graceEndsAt = new Date(endDate);
    graceEndsAt.setDate(graceEndsAt.getDate() + graceDays);
  }

  if (
    (effectiveStatus === "ACTIVE" || effectiveStatus === "TRIAL") &&
    endDate &&
    new Date(endDate) < now
  ) {
    effectiveStatus = graceEndsAt && now < graceEndsAt ? "GRACE" : "EXPIRED";
  }
  // A GRACE status persisted in the DB must not stay active past its window
  // just because the hourly worker has not run yet.
  if (
    effectiveStatus === "GRACE" &&
    graceEndsAt &&
    now >= new Date(graceEndsAt)
  ) {
    effectiveStatus = "EXPIRED";
  }
  if (hotel.status !== "ACTIVE" && effectiveStatus === "ACTIVE") {
    effectiveStatus = "SUSPENDED";
  }

  const isActive = ["ACTIVE", "TRIAL", "GRACE"].includes(effectiveStatus);
  const daysRemaining = endDate
    ? Math.ceil((new Date(endDate).getTime() - now.getTime()) / 86_400_000)
    : null;

  // Merge features from PMS + POS plans
  const featureSet = new Set([
    ...(pmsPlan?.features || []),
    ...(posPlan?.features || []),
  ]);

  // Compute limits
  const pmsLimits = pmsPlan?.limits || {
    maxRooms: 0,
    maxOutlets: 0,
    maxUsers: 0,
    maxProperties: 1,
  };
  const posLimits = posPlan?.limits || {
    maxRooms: 0,
    maxOutlets: 0,
    maxUsers: 0,
    maxProperties: 1,
  };

  const posOutletsAllowed = posPlan
    ? posPlan.limits?.maxOutlets === null
      ? null
      : Math.max(1, Number(sub?.posOutletCount || 1)) *
        Number(posPlan.limits?.maxOutlets || 1)
    : 0;

  let maxRooms = pmsPlan ? pmsLimits.maxRooms : 0;
  let maxOutlets = mergeLimit(pmsLimits.maxOutlets ?? 0, posOutletsAllowed);
  let maxUsers = mergeLimit(pmsLimits.maxUsers ?? 0, posLimits.maxUsers ?? 0);
  let maxProperties = mergeLimit(
    pmsLimits.maxProperties ?? 1,
    posLimits.maxProperties ?? 1,
  );

  // Apply Super Admin per-hotel overrides if explicitly set
  const ov = sub?.limitOverrides || {};
  if (ov.maxRooms !== undefined && ov.maxRooms !== null) maxRooms = ov.maxRooms;
  if (ov.maxOutlets !== undefined && ov.maxOutlets !== null)
    maxOutlets = ov.maxOutlets;
  if (ov.maxUsers !== undefined && ov.maxUsers !== null) maxUsers = ov.maxUsers;
  if (ov.maxProperties !== undefined && ov.maxProperties !== null)
    maxProperties = ov.maxProperties;

  return {
    hotelId: String(hotel._id),
    hotelStatus: hotel.status,
    subscriptionId: sub ? String(sub._id) : null,
    status: effectiveStatus,
    isActive,
    isInGrace: effectiveStatus === "GRACE",
    expiringSoon:
      daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 14,
    daysRemaining,
    graceDays,
    graceEndsAt,
    ownerContact: owner
      ? {
          name: owner.name || "Property owner",
          email: owner.email || hotel.email,
          phone: owner.phone || hotel.phone || "",
        }
      : {
          name: "Property owner",
          email: hotel.email,
          phone: hotel.phone || "",
        },
    activationMode: sub?.activationMode || "DIRECT_ADMIN",
    billingCycle: sub?.billingCycle || "MONTHLY",
    startDate: sub?.startDate || hotel.subscriptionStartDate || null,
    endDate,
    pmsPlan: pmsPlan
      ? {
          code: pmsPlan.code,
          name: pmsPlan.name,
          family: pmsPlan.family,
          devicesIncluded: pmsPlan.devicesIncluded,
        }
      : null,
    posPlan: posPlan
      ? {
          code: posPlan.code,
          name: posPlan.name,
          family: posPlan.family,
          devicesIncluded: posPlan.devicesIncluded,
        }
      : null,
    posOutletCount: sub?.posOutletCount || 0,
    devicesIncluded: Boolean(
      pmsPlan?.devicesIncluded || posPlan?.devicesIncluded,
    ),
    customPricing: sub?.customPricing || null,
    limitOverrides: sub?.limitOverrides || null,
    queuedPlan:
      sub?.queuedPlan?.effectiveFrom &&
      (sub.queuedPlan.pmsPlanCode || sub.queuedPlan.posPlanCode)
        ? sub.queuedPlan
        : null,
    features: Array.from(featureSet),
    limits: {
      maxRooms,
      maxOutlets,
      maxUsers,
      maxProperties,
    },
    usage: {
      rooms: roomsUsed,
      outlets: outletsUsed,
      users: usersUsed,
      properties: propertiesUsed,
    },
  };
}
