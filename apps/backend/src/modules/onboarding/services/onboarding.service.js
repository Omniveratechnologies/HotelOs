import crypto from "node:crypto";

import Hotel from "#/modules/hotels/models/Hotel.js";
import User from "#/modules/users/models/User.js";
import SubscriptionPlan from "#/modules/subscriptions/models/SubscriptionPlan.js";
import SubscriptionInvoice from "#/modules/subscriptions/models/SubscriptionInvoice.js";
import SubscriptionOffer from "#/modules/subscriptions/models/SubscriptionOffer.js";
import HotelSubscription from "#/modules/subscriptions/models/HotelSubscription.js";
import { calculateSubscriptionQuote } from "#/modules/subscriptions/services/entitlement.service.js";
import { generateSubscriptionInvoiceNumber } from "#/modules/subscriptions/services/invoiceNumber.service.js";
import {
  createCashfreeOrder,
  fetchCashfreeOrder,
  getPlatformCashfreeConfig,
} from "#/config/cashfree.js";
import { env } from "#/config/env.js";
import logger from "#/utils/logger.js";

import OnboardingCheckout from "../models/OnboardingCheckout.js";
import {
  GATEWAY_CANCEL_STATUSES,
  GATEWAY_FAILURE_STATUSES,
  ONBOARDING_ORDER_PREFIX,
  ONBOARDING_REASON,
  ONBOARDING_SESSION_HOURS,
  ONBOARDING_STATUS,
} from "../constants.js";

function httpError(message, statusCode = 400, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (code) err.code = code;
  return err;
}

function computePeriodEnd(startDate, billingCycle) {
  const end = new Date(startDate);
  if (billingCycle === "ANNUAL") end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  return end;
}

function makeOrderId(token, attempt) {
  return `${ONBOARDING_ORDER_PREFIX}_${token.slice(0, 12)}_${attempt}_${Date.now().toString(36)}`;
}

function makeHotelCode(name) {
  const prefix = String(name || "HOT")
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 4)
    .toUpperCase()
    .padEnd(3, "X");
  return `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

async function uniqueHotelEmail(preferred, hotelCode) {
  const candidate = String(preferred || "")
    .trim()
    .toLowerCase();
  if (candidate && !(await Hotel.exists({ email: candidate })))
    return candidate;
  const [local, domain] = candidate.split("@");
  const fallback =
    local && domain
      ? `${local}+${hotelCode.toLowerCase()}@${domain}`
      : `${hotelCode.toLowerCase()}@hotelos.local`;
  return fallback;
}

/**
 * Validate that every selected plan is a live, public, fixed-price HOTELOS plan.
 * NEXUS/custom plans are sales-assisted and must never enter self-serve checkout.
 */
async function resolvePropertyPlans(plans) {
  const result = { pmsPlanCode: null, posPlanCode: null, posOutletCount: 0 };
  const codes = [
    ...new Set(plans.map((p) => String(p.planCode).toUpperCase())),
  ];
  const found = await SubscriptionPlan.find({ code: { $in: codes } }).lean();
  const byCode = new Map(found.map((p) => [p.code, p]));

  for (const selection of plans) {
    const code = String(selection.planCode).toUpperCase();
    const plan = byCode.get(code);
    if (!plan) throw httpError(`Unknown plan: ${code}`);
    if (!plan.isActive || !plan.isPublic) {
      throw httpError(`Plan ${code} is not available for self-service`);
    }
    if (plan.family !== "HOTELOS" || plan.pricingModel !== "FIXED") {
      throw httpError(
        `Plan ${code} requires a custom quote. Please contact our sales team.`,
      );
    }
    const isPos = plan.isPerOutlet === true || code === "HOTELOS_POS";
    if (isPos) {
      if (result.posPlanCode && result.posPlanCode !== code) {
        throw httpError("Only one POS plan can be selected per property");
      }
      result.posPlanCode = code;
      result.posOutletCount = Number(selection.outletCount || 1);
    } else {
      if (result.pmsPlanCode && result.pmsPlanCode !== code) {
        throw httpError("Only one PMS plan can be selected per property");
      }
      result.pmsPlanCode = code;
    }
  }
  if (!result.pmsPlanCode && !result.posPlanCode) {
    throw httpError("Select at least one plan for each property");
  }
  return result;
}

export async function buildOnboardingQuote(body) {
  const perProperty = [];
  const allLineItems = [];
  let cartSubtotal = 0;
  let cartDiscount = 0;
  let cartGst = 0;

  // Enforce maxProperties against the owner's existing subscription.
  const existingSub = await HotelSubscription.findOne({
    hotelId: body.hotelId,
    status: { $in: ["ACTIVE", "TRIAL", "GRACE"] },
  }).lean();
  const maxProperties = existingSub?.maxProperties ?? 1;
  if (body.properties.length > maxProperties) {
    throw httpError(
      `This plan allows up to ${maxProperties} property/ies. You selected ${body.properties.length}.`,
      400,
      "MAX_PROPERTIES_EXCEEDED",
    );
  }

  // Calculate each property's quote WITHOUT the offer code — the discount
  // must be applied once across the total cart, not per property (a flat
  // cart-level promo must not multiply across properties).
  for (const [index, property] of body.properties.entries()) {
    const resolved = await resolvePropertyPlans(property.plans);
    const quote = await calculateSubscriptionQuote({
      pmsPlanCode: resolved.pmsPlanCode,
      posPlanCode: resolved.posPlanCode,
      posOutletCount: resolved.posOutletCount,
      billingCycle: body.billingCycle,
      hotelId: body.hotelId,
    });
    perProperty.push({
      index,
      propertyName: property.name,
      businessType: property.businessType,
      pmsPlanCode: resolved.pmsPlanCode,
      posPlanCode: resolved.posPlanCode,
      posOutletCount: resolved.posOutletCount,
      lineItems: quote.lineItems,
      subtotal: quote.subtotal,
      discountAmount: quote.discountAmount,
      gstAmount: quote.gstAmount,
      totalAmount: quote.totalAmount,
      offerCode: null,
    });
    allLineItems.push(...quote.lineItems);
    cartSubtotal += quote.subtotal;
    cartDiscount += quote.discountAmount;
    cartGst += quote.gstAmount;
  }

  if (cartSubtotal <= 0) {
    throw httpError("The selected plans produced an empty quote");
  }

  // Apply a flat/cart-level offer code ONCE against the total cart subtotal.
  let appliedOfferCode = null;
  if (body.offerCode) {
    const now = new Date();
    const offer = await SubscriptionOffer.findOne({
      code: String(body.offerCode).trim().toUpperCase(),
      isActive: true,
    }).lean();
    if (!offer) {
      throw httpError("Invalid or inactive promo/offer code", 400);
    }
    if (offer.validFrom && new Date(offer.validFrom) > now) {
      throw httpError("This offer is not active yet", 400);
    }
    if (offer.validUntil && new Date(offer.validUntil) < now) {
      throw httpError("This offer has expired", 400);
    }
    if (
      offer.maxRedemptions !== null &&
      offer.usedCount >= offer.maxRedemptions
    ) {
      throw httpError("Offer redemption limit reached", 400);
    }
    if (
      Array.isArray(offer.applicablePlanCodes) &&
      offer.applicablePlanCodes.length > 0
    ) {
      const selectedCodes = perProperty
        .flatMap((p) => [p.pmsPlanCode, p.posPlanCode])
        .filter(Boolean);
      const matches = selectedCodes.some((c) =>
        offer.applicablePlanCodes.includes(c),
      );
      if (!matches) {
        throw httpError("Offer is not applicable to the selected plan", 400);
      }
    }
    if (offer.discountType === "PERCENT") {
      cartDiscount = Number(
        ((cartSubtotal * Number(offer.discountValue)) / 100).toFixed(2),
      );
    } else {
      cartDiscount = Math.min(cartSubtotal, Number(offer.discountValue));
    }
    appliedOfferCode = offer.code;
  }

  // Use the hotel's configured tax percent for the cart-level summary.
  let cartGstPercent = 18;
  if (body.hotelId) {
    const Hotel = (await import("#/modules/hotels/models/Hotel.js")).default;
    const hotel = await Hotel.findById(body.hotelId)
      .select("taxPercent")
      .lean();
    if (hotel && Number.isFinite(Number(hotel.taxPercent))) {
      cartGstPercent = Number(hotel.taxPercent);
    }
  }

  const totalAmount = Number(
    (cartSubtotal - cartDiscount + cartGst).toFixed(2),
  );
  return {
    lineItems: allLineItems,
    subtotal: Number(cartSubtotal.toFixed(2)),
    discountAmount: Number(cartDiscount.toFixed(2)),
    gstPercent: cartGstPercent,
    gstAmount: Number(cartGst.toFixed(2)),
    totalAmount,
    offerCode: appliedOfferCode,
    perProperty,
  };
}

async function ensureIdentityAvailable(owner, excludeUserId = null) {
  const email = owner.email.trim().toLowerCase();
  const username = owner.username.trim().toLowerCase();
  const filter = {
    $or: [{ email }, { username }],
  };
  if (excludeUserId) {
    filter._id = { $ne: excludeUserId };
  }
  const existing = await User.findOne(filter).select("_id").lean();
  if (existing) {
    throw httpError(
      "An account with this email or username already exists. Please sign in or use different details.",
      409,
      "IDENTITY_EXISTS",
    );
  }
}

export async function createOnboardingCheckout(body) {
  const quote = await buildOnboardingQuote(body);
  const owner = {
    name: body.owner.name.trim(),
    email: body.owner.email.trim().toLowerCase(),
    username: body.owner.username.trim().toLowerCase(),
  };
  await ensureIdentityAvailable(owner);

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + ONBOARDING_SESSION_HOURS * 60 * 60 * 1000,
  );

  // The User model hashes the password in its pre-save hook. Creating the
  // dormant account now means no plaintext password is ever persisted or
  // carried through the payment lifecycle.
  const dormantUser = await User.create({
    name: owner.name,
    username: owner.username,
    email: owner.email,
    password: body.owner.password,
    role: "SUB_ADMIN",
    hotelId: null,
    ownerKey: owner.email,
    allowedHotelIds: [],
    isActive: false,
    mustChangePassword: false,
  });

  const checkout = await OnboardingCheckout.create({
    token,
    owner,
    dormantUserId: String(dormantUser._id),
    properties: body.properties,
    billingCycle: body.billingCycle,
    offerCode: body.offerCode || null,
    quote,
    expiresAt,
    status: ONBOARDING_STATUS.PENDING,
  });

  let cfConfig;
  let orderId;
  try {
    cfConfig = getPlatformCashfreeConfig();
    orderId = makeOrderId(token, 1);
    const returnUrl = `${env.frontendUrls.marketing}/checkout/return?token=${token}&order_id=${orderId}`;
    const cfOrder = await createCashfreeOrder({
      appId: cfConfig.appId,
      secretKey: cfConfig.secretKey,
      cfEnv: cfConfig.env,
      apiVersion: cfConfig.apiVersion,
      orderId,
      orderAmount: quote.totalAmount,
      customerDetails: {
        customerId: `hotelos_${token.slice(0, 20)}`,
        customerName: owner.name,
        customerEmail: owner.email,
        customerPhone: body.properties[0]?.phone || "",
      },
      orderMeta: { return_url: returnUrl },
      orderNote: `HotelOS self-onboarding (${body.properties.length} property/properties)`,
    });

    checkout.cfOrderId = orderId;
    checkout.paymentSessionId = cfOrder.payment_session_id;
    await checkout.save();
  } catch (err) {
    // Never leave a dormant account or checkout behind when the gateway order
    // could not be created.
    await Promise.all([
      User.deleteOne({ _id: dormantUser._id }),
      OnboardingCheckout.deleteOne({ _id: checkout._id }),
    ]);
    throw err;
  }

  return {
    token: checkout.token,
    orderId,
    paymentSessionId: checkout.paymentSessionId,
    environment: cfConfig.env,
    expiresAt: checkout.expiresAt,
    summary: {
      totalAmount: quote.totalAmount,
      gstAmount: quote.gstAmount,
      subtotal: quote.subtotal,
      discountAmount: quote.discountAmount,
      properties: body.properties.length,
    },
  };
}

export function publicCheckout(checkout) {
  const status =
    checkout.status === ONBOARDING_STATUS.PENDING &&
    checkout.expiresAt &&
    new Date(checkout.expiresAt) < new Date()
      ? ONBOARDING_STATUS.EXPIRED
      : checkout.status;
  return {
    token: checkout.token,
    status,
    reason:
      status === ONBOARDING_STATUS.PAID
        ? ""
        : checkout.reason ||
          (status === ONBOARDING_STATUS.EXPIRED
            ? ONBOARDING_REASON.EXPIRED
            : ONBOARDING_REASON.PENDING),
    orderId: checkout.cfOrderId,
    expiresAt: checkout.expiresAt,
    attempts: checkout.attempts,
    billingCycle: checkout.billingCycle,
    offerCode: checkout.offerCode,
    owner: {
      name: checkout.owner.name,
      email: checkout.owner.email,
      username: checkout.owner.username,
    },
    properties: checkout.properties,
    quote: checkout.quote,
    lastGatewayStatus: checkout.lastGatewayStatus,
  };
}

export async function retryOnboardingCheckout(token) {
  const checkout = await OnboardingCheckout.findOne({ token });
  if (!checkout) throw httpError("Checkout not found", 404);
  if (checkout.provisioningComplete) {
    throw httpError("This checkout has already been completed", 409);
  }
  if (
    ![
      ONBOARDING_STATUS.FAILED,
      ONBOARDING_STATUS.CANCELLED,
      ONBOARDING_STATUS.EXPIRED,
      ONBOARDING_STATUS.PENDING,
    ].includes(checkout.status)
  ) {
    throw httpError(
      "Only a failed, cancelled, expired or pending checkout can be retried",
      409,
    );
  }

  const cfConfig = getPlatformCashfreeConfig();
  const orderId = makeOrderId(token, checkout.attempts + 1);
  const returnUrl = `${env.frontendUrls.marketing}/checkout/return?token=${token}&order_id=${orderId}`;
  const cfOrder = await createCashfreeOrder({
    appId: cfConfig.appId,
    secretKey: cfConfig.secretKey,
    cfEnv: cfConfig.env,
    apiVersion: cfConfig.apiVersion,
    orderId,
    orderAmount: checkout.quote.totalAmount,
    customerDetails: {
      customerId: `hotelos_${token.slice(0, 20)}`,
      customerName: checkout.owner.name,
      customerEmail: checkout.owner.email,
      customerPhone: checkout.properties[0]?.phone || "",
    },
    orderMeta: { return_url: returnUrl },
    orderNote: `HotelOS self-onboarding retry ${checkout.attempts + 1}`,
  });

  checkout.cfOrderId = orderId;
  checkout.paymentSessionId = cfOrder.paymentSessionId;
  checkout.attempts += 1;
  checkout.status = ONBOARDING_STATUS.PENDING;
  checkout.reason = ONBOARDING_REASON.PENDING;
  checkout.lastGatewayStatus = null;
  checkout.expiresAt = new Date(
    Date.now() + ONBOARDING_SESSION_HOURS * 60 * 60 * 1000,
  );
  await checkout.save();

  return {
    token: checkout.token,
    orderId,
    paymentSessionId: checkout.paymentSessionId,
    environment: cfConfig.env,
    expiresAt: checkout.expiresAt,
  };
}

export async function cancelOnboardingCheckout(token) {
  const checkout = await OnboardingCheckout.findOne({ token });
  if (!checkout) throw httpError("Checkout not found", 404);
  if (
    checkout.status === ONBOARDING_STATUS.PAID ||
    checkout.provisioningComplete
  ) {
    throw httpError("A completed checkout cannot be cancelled", 409);
  }
  checkout.status = ONBOARDING_STATUS.CANCELLED;
  checkout.reason = ONBOARDING_REASON.CANCELLED;
  await checkout.save();
  return publicCheckout(checkout);
}

async function redeemOfferOnce(checkout) {
  if (!checkout.offerCode) return;
  const offer = await SubscriptionOffer.findOne({
    code: checkout.offerCode,
  }).lean();
  if (!offer) return;
  if (offer.maxRedemptions !== null && offer.usedCount >= offer.maxRedemptions)
    return;
  await SubscriptionOffer.updateOne(
    {
      _id: offer._id,
      ...(offer.maxRedemptions === null
        ? {}
        : { usedCount: { $lt: offer.maxRedemptions } }),
    },
    { $inc: { usedCount: 1 } },
  );
}

async function provision(checkout, cfPaymentId) {
  // CAS claim: only one caller (webhook or client verify) may provision.
  const claimed = await OnboardingCheckout.updateOne(
    {
      _id: checkout._id,
      provisioningComplete: { $ne: true },
      status: ONBOARDING_STATUS.PAID,
    },
    { $set: { provisioningComplete: true, paidAt: new Date() } },
  );
  if (claimed.modifiedCount === 0) return;

  const startDate = new Date();
  const endDate = computePeriodEnd(startDate, checkout.billingCycle);
  const hotelIds = [];
  let primaryHotelId = null;

  for (const [index, property] of checkout.properties.entries()) {
    const quotePart = checkout.quote.perProperty[index];
    const hotelCode = makeHotelCode(property.name);
    const email = await uniqueHotelEmail(property.email, hotelCode);
    const hotel = await Hotel.create({
      name: property.name,
      hotelCode,
      email,
      phone: property.phone || "",
      address: property.address || "",
      city: property.city || "",
      state: property.state || "",
      pincode: property.pincode || "",
      gstin: property.gstin || "",
      taxPercent: Number(property.taxPercent ?? 12),
      checkInTime: property.checkInTime || "14:00",
      checkOutTime: property.checkOutTime || "12:00",
      country: "India",
      currency: "INR",
      status: "ACTIVE",
      ownerKey: checkout.owner.email,
      subscriptionStartDate: startDate,
      subscriptionEndDate: endDate,
      planCode: quotePart?.pmsPlanCode || quotePart?.posPlanCode || null,
    });
    hotelIds.push(String(hotel._id));
    if (!primaryHotelId) primaryHotelId = hotel._id;

    await HotelSubscription.create({
      hotelId: hotel._id,
      pmsPlanCode: quotePart?.pmsPlanCode || null,
      posPlanCode: quotePart?.posPlanCode || null,
      posOutletCount: quotePart?.posOutletCount || 0,
      billingCycle: checkout.billingCycle,
      status: "ACTIVE",
      activationMode: "CASHFREE_CHECKOUT",
      startDate,
      endDate,
      appliedOfferCode: checkout.offerCode || null,
    });

    await SubscriptionInvoice.create({
      invoiceNumber: await generateSubscriptionInvoiceNumber(),
      hotelId: hotel._id,
      pmsPlanCode: quotePart?.pmsPlanCode || null,
      posPlanCode: quotePart?.posPlanCode || null,
      posOutletCount: quotePart?.posOutletCount || 0,
      billingCycle: checkout.billingCycle,
      lineItems: quotePart?.lineItems || [],
      subtotal: quotePart?.subtotal || 0,
      discountAmount: quotePart?.discountAmount || 0,
      offerCode: quotePart?.offerCode || null,
      offerRedeemed: index === 0,
      gstPercent: 18,
      gstAmount: quotePart?.gstAmount || 0,
      totalAmount: quotePart?.totalAmount || 0,
      gateway: "CASHFREE",
      status: "PAID",
      cfOrderId: checkout.cfOrderId,
      cfPaymentId: cfPaymentId || null,
      paidAt: new Date(),
      periodStart: startDate,
      periodEnd: endDate,
      intent: "NEW",
      effectiveFrom: startDate,
      notes: `Self-service onboarding ${checkout.token.slice(0, 12)}`,
    });
  }

  const owner = await User.findByIdAndUpdate(
    checkout.dormantUserId,
    {
      $set: {
        hotelId: primaryHotelId,
        ownerKey: checkout.owner.email,
        allowedHotelIds: hotelIds,
        isActive: true,
        subscriptionStartDate: startDate,
        subscriptionEndDate: endDate,
      },
    },
    { new: true },
  );
  if (!owner) {
    throw new Error(
      `Dormant owner account missing for ${checkout.token.slice(0, 12)}`,
    );
  }

  await redeemOfferOnce(checkout);
  try {
    const { sendOnboardingWelcomeEmail } =
      await import("#/shared/services/email.service.js");
    await sendOnboardingWelcomeEmail({
      email: checkout.owner.email,
      name: checkout.owner.name,
      loginUrl: `${env.frontendUrls.subAdmin}/login`,
    });
  } catch (err) {
    logger.warn({ err: err.message }, "Onboarding welcome email failed");
  }
  await OnboardingCheckout.updateOne(
    { _id: checkout._id },
    {
      $set: {
        provisionedHotelIds: hotelIds,
        provisionedUserId: String(owner._id),
      },
    },
  );
  logger.info(
    { token: checkout.token.slice(0, 12), hotels: hotelIds.length },
    "Self-service onboarding provisioned",
  );
}

export async function applyGatewayStatus(checkout, paymentStatus, cfPaymentId) {
  if (paymentStatus === "SUCCESS") {
    const claimed = await OnboardingCheckout.updateOne(
      {
        _id: checkout._id,
        status: {
          $in: [
            ONBOARDING_STATUS.PENDING,
            ONBOARDING_STATUS.FAILED,
            ONBOARDING_STATUS.CANCELLED,
            ONBOARDING_STATUS.EXPIRED,
          ],
        },
      },
      {
        $set: {
          status: ONBOARDING_STATUS.PAID,
          reason: "",
          lastGatewayStatus: paymentStatus,
        },
      },
    );
    if (
      claimed.modifiedCount === 0 &&
      checkout.status !== ONBOARDING_STATUS.PAID
    ) {
      return OnboardingCheckout.findById(checkout._id).lean();
    }
    await provision(
      await OnboardingCheckout.findById(checkout._id),
      cfPaymentId,
    );
    return OnboardingCheckout.findById(checkout._id).lean();
  }

  if (GATEWAY_FAILURE_STATUSES.includes(paymentStatus)) {
    const reason = GATEWAY_CANCEL_STATUSES.includes(paymentStatus)
      ? ONBOARDING_REASON.CANCELLED
      : ONBOARDING_REASON.FAILED;
    const status = GATEWAY_CANCEL_STATUSES.includes(paymentStatus)
      ? ONBOARDING_STATUS.CANCELLED
      : ONBOARDING_STATUS.FAILED;
    await OnboardingCheckout.updateOne(
      { _id: checkout._id, status: { $ne: ONBOARDING_STATUS.PAID } },
      { $set: { status, reason, lastGatewayStatus: paymentStatus } },
    );
  } else {
    await OnboardingCheckout.updateOne(
      { _id: checkout._id, status: ONBOARDING_STATUS.PENDING },
      { $set: { lastGatewayStatus: paymentStatus || "PENDING" } },
    );
  }
  return OnboardingCheckout.findById(checkout._id).lean();
}

export async function verifyOnboardingPayment(checkout) {
  const cfConfig = getPlatformCashfreeConfig();
  const result = await fetchCashfreeOrder({
    appId: cfConfig.appId,
    secretKey: cfConfig.secretKey,
    cfEnv: cfConfig.env,
    apiVersion: cfConfig.apiVersion,
    orderId: checkout.cfOrderId,
  });
  const status =
    result.successfulPayment?.payment_status ||
    result.order?.order_status ||
    "PENDING";
  return applyGatewayStatus(
    checkout,
    status,
    result.successfulPayment?.cf_payment_id,
  );
}

export async function handleOnboardingWebhook(payload) {
  const orderId = payload?.data?.order?.order_id;
  if (!orderId || !orderId.startsWith(`${ONBOARDING_ORDER_PREFIX}_`))
    return false;
  const checkout = await OnboardingCheckout.findOne({ cfOrderId: orderId });
  if (!checkout) {
    logger.warn({ orderId }, "Onboarding webhook for unknown order ignored");
    return true;
  }
  await applyGatewayStatus(
    checkout,
    payload?.data?.payment?.payment_status ||
      payload?.data?.order?.order_status ||
      "PENDING",
    payload?.data?.payment?.cf_payment_id,
  );
  return true;
}

export async function createAbandonedLead(checkout) {
  const Lead = (await import("#/modules/leads/models/Lead.js")).default;
  const plans = checkout.properties
    .flatMap((p) => p.plans.map((pl) => pl.planCode))
    .join(", ");
  await Lead.create({
    name: checkout.owner.name,
    email: checkout.owner.email,
    phone: checkout.properties[0]?.phone || "",
    businessType: checkout.properties[0]?.businessType || "HOTEL",
    planCode: plans.slice(0, 60),
    message: `Self-service checkout ${checkout.token.slice(0, 12)} did not complete (${checkout.reason || checkout.status}). Properties: ${checkout.properties.length}.`,
    source: "onboarding",
    checkoutToken: checkout.token,
    status: "NEW",
  });
}

export const onboardingSessionDays = () => ONBOARDING_SESSION_HOURS / 24;
