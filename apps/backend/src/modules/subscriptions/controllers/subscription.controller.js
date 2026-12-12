import Hotel from "#/modules/hotels/models/Hotel.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import SubscriptionOffer from "../models/SubscriptionOffer.js";
import HotelSubscription from "../models/HotelSubscription.js";
import SubscriptionInvoice from "../models/SubscriptionInvoice.js";
import SubscriptionWebhookEvent from "../models/SubscriptionWebhookEvent.js";
import { FEATURE_CATALOG, FEATURE_KEYS } from "../constants/planFeatures.js";
import {
  calculateSubscriptionQuote,
  getHotelEntitlements,
  validatePlanCodes,
} from "../services/entitlement.service.js";
import { generateSubscriptionInvoicePdf } from "../services/subscriptionInvoicePdf.service.js";
import { generateSubscriptionInvoiceNumber } from "../services/invoiceNumber.service.js";
import {
  createCashfreeOrder,
  fetchCashfreeOrder,
  getPlatformCashfreeConfig,
  verifyCashfreeWebhookSignature,
} from "#/config/cashfree.js";
import { env } from "#/config/env.js";
import logger from "#/utils/logger.js";

function computePeriodEnd(startDate, billingCycle) {
  const end = new Date(startDate);
  if (billingCycle === "ANNUAL") {
    end.setFullYear(end.getFullYear() + 1);
  } else {
    end.setMonth(end.getMonth() + 1);
  }
  return end;
}

async function activatePaidInvoice(invoice, cfPaymentId) {
  // Atomic guard: webhook and client verify can race; only one may activate.
  const claimed = await SubscriptionInvoice.updateOne(
    { _id: invoice._id, status: { $ne: "PAID" } },
    {
      $set: {
        status: "PAID",
        cfPaymentId: cfPaymentId || invoice.cfPaymentId,
        paidAt: new Date(),
      },
    },
  );
  if (claimed.modifiedCount === 0) {
    return SubscriptionInvoice.findById(invoice._id).lean();
  }

  invoice.status = "PAID";
  invoice.cfPaymentId = cfPaymentId || invoice.cfPaymentId;
  invoice.paidAt = new Date();

  const startDate = invoice.periodStart || new Date();
  const endDate =
    invoice.periodEnd || computePeriodEnd(startDate, invoice.billingCycle);

  if (invoice.intent === "DOWNGRADE") {
    // A downgrade is paid now but applied at the existing paid expiry. Current
    // access and features are untouched until then; no prorated credit is given.
    await HotelSubscription.findOneAndUpdate(
      { hotelId: invoice.hotelId },
      {
        $set: {
          queuedPlan: {
            pmsPlanCode: invoice.pmsPlanCode,
            posPlanCode: invoice.posPlanCode,
            posOutletCount: invoice.posOutletCount || 0,
            billingCycle: invoice.billingCycle,
            effectiveFrom: startDate,
            invoiceId: invoice._id,
          },
        },
      },
      { upsert: true, new: true },
    );
    return invoice;
  }

  const sub = await HotelSubscription.findOneAndUpdate(
    { hotelId: invoice.hotelId },
    {
      $set: {
        pmsPlanCode: invoice.pmsPlanCode,
        posPlanCode: invoice.posPlanCode,
        posOutletCount: invoice.posOutletCount || 0,
        billingCycle: invoice.billingCycle,
        status: "ACTIVE",
        startDate,
        endDate,
        appliedOfferCode: invoice.offerCode || null,
        activeInvoiceId: invoice._id,
      },
      $unset: { queuedPlan: 1 },
    },
    { upsert: true, new: true },
  );

  if (invoice.offerCode && !invoice.offerRedeemed) {
    const offer = await SubscriptionOffer.findOne({ code: invoice.offerCode })
      .select("maxRedemptions usedCount")
      .lean();
    if (
      offer &&
      (offer.maxRedemptions === null || offer.usedCount < offer.maxRedemptions)
    ) {
      await SubscriptionOffer.updateOne(
        {
          code: invoice.offerCode,
          ...(offer.maxRedemptions === null
            ? {}
            : { usedCount: { $lt: offer.maxRedemptions } }),
        },
        { $inc: { usedCount: 1 } },
      );
    }
    // Mark as redeemed so a duplicate webhook never increments twice.
    invoice.offerRedeemed = true;
    await invoice.save();
  }

  await Hotel.updateOne(
    { _id: invoice.hotelId },
    {
      $set: {
        status: "ACTIVE",
        subscriptionStartDate: startDate,
        subscriptionEndDate: endDate,
        planCode: sub.pmsPlanCode || sub.posPlanCode || null,
      },
    },
  );

  return invoice;
}

// ==========================================
// PUBLIC ENDPOINTS (Marketing & Webhooks)
// ==========================================

export async function getFeatureCatalog(req, res, next) {
  try {
    res.json({ catalog: FEATURE_CATALOG, keys: FEATURE_KEYS });
  } catch (err) {
    next(err);
  }
}

/**
 * Minimal, public, read-only status used by guest/QR portals to render the
 * friendly renewal screen. Owner contact is only exposed when access is lost.
 */
export async function getPublicHotelStatus(req, res, next) {
  try {
    const { hotelId } = req.params;
    const entitlements = await getHotelEntitlements(hotelId);
    if (!entitlements)
      return res.status(404).json({ message: "Hotel not found" });
    res.json({
      hotelId,
      status: entitlements.status,
      isActive: entitlements.isActive,
      daysRemaining: entitlements.daysRemaining,
      expiringSoon: entitlements.expiringSoon,
      ownerContact: entitlements.isActive ? null : entitlements.ownerContact,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicPlans(req, res, next) {
  try {
    const plans = await SubscriptionPlan.find({
      isActive: true,
      isPublic: true,
    })
      .sort({ sortOrder: 1 })
      .lean();
    res.json({ plans });
  } catch (err) {
    next(err);
  }
}

export async function handleCashfreeWebhook(req, res, next) {
  try {
    const cfConfig = getPlatformCashfreeConfig();
    const timestamp = req.headers["x-webhook-timestamp"];
    const signature = req.headers["x-webhook-signature"];
    const secret = cfConfig.webhookSecret;
    if (!secret) {
      logger.error("CASHFREE_WEBHOOK_SECRET is not configured");
      return res.status(500).json({ message: "Webhook secret not configured" });
    }

    if (
      !verifyCashfreeWebhookSignature({
        rawBody: req.body,
        timestamp,
        signature,
        secretKey: secret,
      })
    ) {
      logger.warn("Invalid Cashfree subscription webhook signature");
      return res.status(401).json({ message: "Invalid webhook signature" });
    }

    // Reject stale/replayed webhooks (Cashfree sends epoch seconds).
    const sentAt = Number(timestamp);
    if (Number.isFinite(sentAt)) {
      const sentMs = String(timestamp).length <= 10 ? sentAt * 1000 : sentAt;
      if (Math.abs(Date.now() - sentMs) > 5 * 60 * 1000) {
        logger.warn("Stale Cashfree subscription webhook rejected");
        return res.status(401).json({ message: "Stale webhook timestamp" });
      }
    }

    const payload = Buffer.isBuffer(req.body)
      ? JSON.parse(req.body.toString("utf8"))
      : req.body;

    const orderId = payload?.data?.order?.order_id;
    const paymentStatus = payload?.data?.payment?.payment_status;
    const cfPaymentId = payload?.data?.payment?.cf_payment_id;

    // Idempotency: a retry for the same order/payment/status is a no-op.
    const eventKey = `${orderId || "unknown"}:${cfPaymentId || "none"}:${paymentStatus || "unknown"}`;
    try {
      await SubscriptionWebhookEvent.create({
        eventKey,
        eventType: payload?.type || payload?.event || "",
        payload,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.json({ received: true, duplicate: true });
      }
      throw err;
    }

    if (orderId && orderId.startsWith("onb_")) {
      const { handleOnboardingWebhook } =
        await import("#/modules/onboarding/services/onboarding.service.js");
      await handleOnboardingWebhook(payload);
      return res.json({ received: true });
    }

    if (orderId) {
      const invoice = await SubscriptionInvoice.findOne({ cfOrderId: orderId });
      if (invoice && invoice.status !== "PAID") {
        if (paymentStatus === "SUCCESS") {
          await activatePaidInvoice(
            invoice,
            cfPaymentId ? String(cfPaymentId) : null,
          );
        } else if (
          ["FAILED", "CANCELLED", "USER_DROPPED", "VOID", "ABANDONED"].includes(
            paymentStatus,
          )
        ) {
          const terminal = ["CANCELLED", "USER_DROPPED", "VOID"].includes(
            paymentStatus,
          )
            ? "VOID"
            : "FAILED";
          await SubscriptionInvoice.updateOne(
            { _id: invoice._id, status: "PENDING" },
            {
              $set: {
                status: terminal,
                notes: [invoice.notes, `Cashfree webhook: ${paymentStatus}`]
                  .filter(Boolean)
                  .join(" | "),
              },
            },
          );
        }
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// SUB-ADMIN ENDPOINTS (/me)
// ==========================================

export async function getMySubscription(req, res, next) {
  try {
    const hotelId = req.user.hotelId;
    if (!hotelId) {
      return res
        .status(400)
        .json({ message: "No hotel associated with account" });
    }

    const [entitlements, availablePlans, pendingInvoice] = await Promise.all([
      getHotelEntitlements(hotelId),
      SubscriptionPlan.find({ isActive: true, pricingModel: "FIXED" })
        .sort({ sortOrder: 1 })
        .lean(),
      SubscriptionInvoice.findOne({ hotelId, status: "PENDING" })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.json({
      entitlements,
      availablePlans,
      pendingInvoice,
    });
  } catch (err) {
    next(err);
  }
}

export async function validateOffer(req, res, next) {
  try {
    await validatePlanCodes(req.validated.body);
    const body = req.validated.body;
    const creditAmount =
      body.intent === "UPGRADE" && req.user.hotelId
        ? await computeUpgradeCredit(req.user.hotelId)
        : 0;
    const quote = await calculateSubscriptionQuote({ ...body, creditAmount });
    res.json({ quote });
  } catch (err) {
    next(err);
  }
}

async function computeUpgradeCredit(hotelId) {
  const paid = await SubscriptionInvoice.findOne({ hotelId, status: "PAID" })
    .sort({ paidAt: -1 })
    .lean();
  if (!paid?.periodStart || !paid?.periodEnd) return 0;
  const span =
    new Date(paid.periodEnd).getTime() - new Date(paid.periodStart).getTime();
  const remaining = new Date(paid.periodEnd).getTime() - Date.now();
  if (span <= 0 || remaining <= 0) return 0;
  // Credit on a GST-exclusive basis: use subtotal minus discount, not the
  // GST-inclusive totalAmount, so the credit never overstates the refundable
  // amount. Cap at 100% is applied in calculateSubscriptionQuote.
  const gstExclusive = Number(
    ((paid.subtotal || 0) - (paid.discountAmount || 0)).toFixed(2),
  );
  return Number(((gstExclusive * remaining) / span).toFixed(2));
}

/**
 * Resolve billing intent: EXTEND starts at the current expiry; UPGRADE gives
 * credit for the unused portion of the current paid period.
 */
async function resolveBillingIntent({ hotelId, body }) {
  const intent = body.intent || "NEW";
  const current = await HotelSubscription.findOne({ hotelId }).lean();
  const creditAmount =
    intent === "UPGRADE" ? await computeUpgradeCredit(hotelId) : 0;
  let periodStart = new Date();
  if (
    (intent === "EXTEND" || intent === "DOWNGRADE") &&
    current?.endDate &&
    new Date(current.endDate) > periodStart
  ) {
    periodStart = new Date(current.endDate);
  }
  return {
    intent,
    creditAmount,
    periodStart,
    periodEnd: computePeriodEnd(periodStart, body.billingCycle),
  };
}

async function validateDowngrade({ hotelId, body }) {
  const current = await HotelSubscription.findOne({ hotelId }).lean();
  if (!current?.endDate || new Date(current.endDate) <= new Date()) {
    const err = new Error("A downgrade requires an active paid period");
    err.statusCode = 400;
    throw err;
  }
  if (
    current.queuedPlan?.effectiveFrom &&
    (current.queuedPlan?.pmsPlanCode || current.queuedPlan?.posPlanCode)
  ) {
    const err = new Error("A downgrade is already queued for this property");
    err.statusCode = 409;
    throw err;
  }
  const codesOf = (sub) =>
    [sub?.pmsPlanCode, sub?.posPlanCode]
      .filter(Boolean)
      .map((c) => c.toUpperCase());
  const monthlyTotal = async (codes, outlets) => {
    if (!codes.length) return 0;
    const plans = await SubscriptionPlan.find({ code: { $in: codes } }).lean();
    return plans.reduce((sum, plan) => {
      const quantity = plan.isPerOutlet ? Math.max(1, Number(outlets || 1)) : 1;
      return sum + Number(plan.monthlyPrice || 0) * quantity;
    }, 0);
  };
  const currentCost = await monthlyTotal(
    codesOf(current),
    current.posOutletCount,
  );
  const nextCost = await monthlyTotal(
    [body.pmsPlanCode, body.posPlanCode]
      .filter(Boolean)
      .map((c) => c.toUpperCase()),
    body.posOutletCount,
  );
  if (!(nextCost < currentCost)) {
    const err = new Error(
      "Choose a lower-cost plan to downgrade. Use Extend or Upgrade for other changes.",
    );
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Shared checkout builder used by both Sub-Admin self-service and the
 * Super-Admin "generate payment link" action.
 */
async function buildCashfreeCheckout({ hotel, user, body }) {
  const cfConfig = getPlatformCashfreeConfig();
  const {
    invoiceId,
    pmsPlanCode,
    posPlanCode,
    posOutletCount,
    billingCycle,
    offerCode,
  } = body;
  const hotelId = hotel._id;

  // Sub-Admins self-service must not select custom-priced plans or create
  // ₹0 orders — custom pricing is a Super-Admin/Nexus action.
  if (user.role === "SUB_ADMIN") {
    const isCustom =
      (pmsPlanCode && String(pmsPlanCode).toUpperCase() === "CUSTOM") ||
      (posPlanCode && String(posPlanCode).toUpperCase() === "CUSTOM");
    if (isCustom) {
      const err = new Error("Custom pricing is not available in self-service");
      err.statusCode = 403;
      throw err;
    }
  }

  let invoice;
  if (invoiceId) {
    invoice = await SubscriptionInvoice.findOne({
      _id: invoiceId,
      hotelId,
      status: { $in: ["PENDING", "FAILED"] },
    });
    if (!invoice) {
      const err = new Error("Pending invoice not found");
      err.statusCode = 404;
      throw err;
    }
  } else {
    if (!pmsPlanCode && !posPlanCode) {
      const err = new Error("Select at least a PMS plan or a POS plan");
      err.statusCode = 400;
      throw err;
    }
    await validatePlanCodes({ pmsPlanCode, posPlanCode });
    if (body.intent === "DOWNGRADE") {
      await validateDowngrade({ hotelId, body });
    }
    const billing = await resolveBillingIntent({ hotelId, body });

    // Reuse an existing payable invoice ONLY if it matches the same plan,
    // cycle, intent, and offer; otherwise void stale pending checkouts.
    invoice = await SubscriptionInvoice.findOne({
      hotelId,
      status: "PENDING",
      gateway: "CASHFREE",
      pmsPlanCode: pmsPlanCode ? pmsPlanCode.toUpperCase() : null,
      posPlanCode: posPlanCode ? posPlanCode.toUpperCase() : null,
      posOutletCount: posPlanCode ? Math.max(1, posOutletCount || 1) : 0,
      billingCycle,
      intent: billing.intent,
      offerCode: offerCode ? String(offerCode).trim().toUpperCase() : null,
    });
    if (!invoice) {
      // Only expire abandoned invoices that never reached Cashfree and are
      // old enough to be safely considered abandoned. Voiding every pending
      // invoice here would let one browser tab cancel another tab's live order.
      // Timestamps are supplied by the schema's `timestamps: true` option.
      const abandonedBefore = new Date(Date.now() - 60 * 60 * 1000);
      await SubscriptionInvoice.updateMany(
        {
          hotelId,
          status: "PENDING",
          gateway: "CASHFREE",
          cfOrderId: { $in: [null, ""] },
          createdAt: { $lt: abandonedBefore },
        },
        {
          $set: {
            status: "VOID",
            notes: "Abandoned checkout superseded by a new selection",
          },
        },
      );
      const quote = await calculateSubscriptionQuote({
        pmsPlanCode,
        posPlanCode,
        posOutletCount,
        billingCycle,
        offerCode,
        creditAmount: billing.creditAmount,
        hotelId,
      });
      const { periodStart, periodEnd } = billing;
      const sub = await HotelSubscription.findOne({ hotelId }).lean();
      invoice = await SubscriptionInvoice.create({
        invoiceNumber: await generateSubscriptionInvoiceNumber(),
        hotelId,
        subscriptionId: sub?._id || null,
        pmsPlanCode: quote.pmsPlan?.code || null,
        posPlanCode: quote.posPlan?.code || null,
        posOutletCount: quote.posPlan ? Math.max(1, posOutletCount || 1) : 0,
        billingCycle,
        lineItems: quote.lineItems,
        subtotal: quote.subtotal,
        discountAmount: quote.discountAmount,
        offerCode: quote.offerCode,
        gstPercent: quote.gstPercent,
        gstAmount: quote.gstAmount,
        totalAmount: quote.totalAmount,
        gateway: "CASHFREE",
        status: "PENDING",
        periodStart,
        periodEnd,
        intent: billing.intent,
        creditAmount: quote.creditAmount || 0,
        effectiveFrom: periodStart,
      });
    }
  }

  // Reject ₹0 orders — no free checkouts via Cashfree.
  if (!Number.isFinite(invoice.totalAmount) || invoice.totalAmount <= 0) {
    const err = new Error("Subscription amount must be greater than zero");
    err.statusCode = 400;
    throw err;
  }

  const cfOrderId = `sub_${hotel.hotelCode}_${Date.now()}_${invoice._id.toString().slice(-6)}`;
  const returnUrl = `${env.frontendUrls.subAdmin}/billing?cf_order_id={order_id}&invoice_id=${invoice._id}`;

  invoice.cfOrderId = cfOrderId;
  await invoice.save();

  const cfOrder = await createCashfreeOrder({
    appId: cfConfig.appId,
    secretKey: cfConfig.secretKey,
    cfEnv: cfConfig.env,
    apiVersion: cfConfig.apiVersion,
    orderId: cfOrderId,
    orderAmount: invoice.totalAmount,
    orderCurrency: "INR",
    customerDetails: {
      customerId: String(hotel._id),
      customerName: user?.name || hotel.name,
      customerEmail: user?.email || hotel.email,
      customerPhone: hotel.phone,
    },
    orderMeta: { return_url: returnUrl },
    orderNote: `HotelOS Subscription (${invoice.invoiceNumber})`,
  });

  invoice.paymentSessionId = cfOrder.payment_session_id;
  await invoice.save();

  return { invoice, cfOrder, cfConfig };
}

export async function createSubscriptionCheckout(req, res, next) {
  try {
    const hotelId = req.user.hotelId;
    if (!hotelId) {
      return res
        .status(400)
        .json({ message: "No hotel associated with account" });
    }

    const hotel = await Hotel.findById(hotelId).lean();
    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    const { invoice, cfOrder, cfConfig } = await buildCashfreeCheckout({
      hotel,
      user: req.user,
      body: req.validated.body,
    });

    res.json({
      invoice,
      cashfree: {
        orderId: cfOrder.order_id,
        paymentSessionId: cfOrder.payment_session_id,
        environment: cfConfig.env,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifySubscriptionPayment(req, res, next) {
  try {
    const hotelId = req.user.hotelId;
    const { cfOrderId, invoiceId } = req.validated.body;

    const invoice = await SubscriptionInvoice.findOne({
      hotelId,
      ...(invoiceId ? { _id: invoiceId } : {}),
      cfOrderId,
    });
    if (!invoice) {
      return res
        .status(404)
        .json({ message: "Subscription invoice not found" });
    }

    const cfConfig = getPlatformCashfreeConfig();
    const cfResult = await fetchCashfreeOrder({
      appId: cfConfig.appId,
      secretKey: cfConfig.secretKey,
      cfEnv: cfConfig.env,
      apiVersion: cfConfig.apiVersion,
      orderId: cfOrderId,
    });

    if (!cfResult.isPaid) {
      return res.status(400).json({
        message: `Payment not completed (status: ${cfResult.order?.order_status})`,
        orderStatus: cfResult.order?.order_status,
      });
    }

    await activatePaidInvoice(
      invoice,
      cfResult.successfulPayment?.cf_payment_id
        ? String(cfResult.successfulPayment.cf_payment_id)
        : null,
    );

    const entitlements = await getHotelEntitlements(hotelId);
    res.json({
      message: "Subscription activated successfully",
      invoice,
      entitlements,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyInvoices(req, res, next) {
  try {
    const invoices = await SubscriptionInvoice.find({
      hotelId: req.user.hotelId,
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ invoices });
  } catch (err) {
    next(err);
  }
}

export async function downloadInvoicePdf(req, res, next) {
  try {
    const { invoiceId } = req.params;
    const filter =
      req.user.role === "SUPER_ADMIN"
        ? { _id: invoiceId }
        : { _id: invoiceId, hotelId: req.user.hotelId };

    const invoice = await SubscriptionInvoice.findOne(filter).lean();
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    const hotel = await Hotel.findById(invoice.hotelId).lean();
    const pdfBuffer = await generateSubscriptionInvoicePdf(invoice, hotel);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${invoice.invoiceNumber}.pdf"`,
    );
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

// ==========================================
// SUPER ADMIN ENDPOINTS
// ==========================================

export async function getPlatformGatewaySettings(req, res, next) {
  try {
    const { getCachedPlatformGateway } =
      await import("#/config/platformGateway.js");
    res.json({ settings: getCachedPlatformGateway() });
  } catch (err) {
    next(err);
  }
}

export async function updatePlatformGatewaySettings(req, res, next) {
  try {
    const { savePlatformGatewaySettings } =
      await import("#/config/platformGateway.js");
    const settings = await savePlatformGatewaySettings(req.validated.body);
    res.json({ settings, message: "Gateway settings saved" });
  } catch (err) {
    next(err);
  }
}

export async function testPlatformGateway(req, res, next) {
  try {
    const { getEffectivePlatformCashfreeConfig, recordGatewayTest } =
      await import("#/config/platformGateway.js");
    const { createCashfreeClient } = await import("#/config/cashfree.js");
    const cfg = getEffectivePlatformCashfreeConfig();
    if (!cfg.appId || !cfg.secretKey) {
      const msg = "App ID or secret key is missing";
      await recordGatewayTest({ ok: false, message: msg });
      return res.json({ ok: false, environment: cfg.env, message: msg });
    }
    const client = createCashfreeClient({
      appId: cfg.appId,
      secretKey: cfg.secretKey,
      cfEnv: cfg.env,
      apiVersion: cfg.apiVersion,
    });
    let ok = false;
    let message = "Credentials rejected by Cashfree";
    try {
      // A deliberately non-existent order proves authentication without
      // creating any real payment or order.
      await client.PGFetchOrder("hotelos_connectivity_check_000000");
      ok = true;
      message = "Connected successfully";
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) {
        ok = true;
        message = "Connected successfully (test order not found, as expected)";
      } else if (status === 401 || status === 403) {
        message = "Invalid credentials for this environment";
      } else {
        message =
          err?.response?.data?.message || err.message || "Connection failed";
      }
    }
    await recordGatewayTest({ ok, message });
    res.json({ ok, environment: cfg.env, message });
  } catch (err) {
    next(err);
  }
}

export async function listAllPlans(req, res, next) {
  try {
    const plans = await SubscriptionPlan.find().sort({ sortOrder: 1 }).lean();
    res.json({ plans });
  } catch (err) {
    next(err);
  }
}

export async function createPlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.create({
      ...req.validated.body,
      code: req.validated.body.code.toUpperCase(),
    });
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
}

export function onlySuppliedFields(validated, raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return Object.fromEntries(
    Object.entries(validated).filter(([key]) =>
      Object.prototype.hasOwnProperty.call(source, key),
    ),
  );
}

export async function updatePlan(req, res, next) {
  try {
    // `.partial()` schemas still apply Zod defaults for absent keys. Only
    // persist fields the caller actually sent, or a feature-only edit would
    // silently reset pricing and limits to defaults.
    const body = onlySuppliedFields(req.validated.body, req.body);
    if (body.code) body.code = body.code.toUpperCase();
    const plan = await SubscriptionPlan.findByIdAndUpdate(
      req.params.planId,
      { $set: body },
      { new: true, runValidators: true },
    ).lean();
    if (!plan) return res.status(404).json({ message: "Plan not found" });
    res.json({ plan });
  } catch (err) {
    next(err);
  }
}

export async function deletePlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.findById(req.params.planId);
    if (!plan) return res.status(404).json({ message: "Plan not found" });

    const [assigned, invoiced] = await Promise.all([
      HotelSubscription.countDocuments({
        $or: [{ pmsPlanCode: plan.code }, { posPlanCode: plan.code }],
      }),
      SubscriptionInvoice.countDocuments({
        $or: [{ pmsPlanCode: plan.code }, { posPlanCode: plan.code }],
      }),
    ]);
    if (assigned || invoiced) {
      return res.status(409).json({
        message:
          "This plan is assigned to hotels or referenced by invoices. Deactivate it instead of deleting it.",
        assigned,
        invoiced,
      });
    }

    await plan.deleteOne();
    res.json({ message: "Plan deleted" });
  } catch (err) {
    next(err);
  }
}

export async function listOffers(req, res, next) {
  try {
    const offers = await SubscriptionOffer.find()
      .sort({ createdAt: -1 })
      .lean();
    res.json({ offers });
  } catch (err) {
    next(err);
  }
}

export async function createOffer(req, res, next) {
  try {
    const offer = await SubscriptionOffer.create({
      ...req.validated.body,
      code: req.validated.body.code.toUpperCase(),
    });
    res.status(201).json({ offer });
  } catch (err) {
    next(err);
  }
}

export async function updateOffer(req, res, next) {
  try {
    const body = onlySuppliedFields(req.validated.body, req.body);
    if (body.code) body.code = body.code.toUpperCase();
    const offer = await SubscriptionOffer.findByIdAndUpdate(
      req.params.offerId,
      { $set: body },
      { new: true, runValidators: true },
    ).lean();
    if (!offer) return res.status(404).json({ message: "Offer not found" });
    res.json({ offer });
  } catch (err) {
    next(err);
  }
}

export async function deleteOffer(req, res, next) {
  try {
    const offer = await SubscriptionOffer.findByIdAndDelete(req.params.offerId);
    if (!offer) return res.status(404).json({ message: "Offer not found" });
    res.json({ message: "Offer deleted" });
  } catch (err) {
    next(err);
  }
}

export async function listHotelSubscriptions(req, res, next) {
  try {
    const hotels = await Hotel.find().sort({ createdAt: -1 }).lean();
    const subscriptions = await Promise.all(
      hotels.map(async (h) => {
        const entitlements = await getHotelEntitlements(h._id);
        return Object.assign(
          {
            hotelId: String(h._id),
            hotelName: h.name,
            hotelCode: h.hotelCode,
            email: h.email,
          },
          entitlements,
        );
      }),
    );
    res.json({ subscriptions });
  } catch (err) {
    next(err);
  }
}

export async function upsertHotelSubscription(req, res, next) {
  try {
    const { hotelId } = req.params;
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });

    const body = req.validated.body;
    await validatePlanCodes(body);
    const startDate = body.startDate ? new Date(body.startDate) : new Date();
    const endDate = body.endDate
      ? new Date(body.endDate)
      : computePeriodEnd(startDate, body.billingCycle);

    const status =
      body.status ||
      (body.activationMode === "CASHFREE_CHECKOUT"
        ? "PENDING_PAYMENT"
        : "ACTIVE");

    const sub = await HotelSubscription.findOneAndUpdate(
      { hotelId },
      {
        $set: {
          pmsPlanCode: body.pmsPlanCode ? body.pmsPlanCode.toUpperCase() : null,
          posPlanCode: body.posPlanCode ? body.posPlanCode.toUpperCase() : null,
          posOutletCount: body.posOutletCount || 0,
          billingCycle: body.billingCycle,
          status,
          activationMode: body.activationMode,
          startDate,
          endDate,
          appliedOfferCode: body.offerCode
            ? body.offerCode.toUpperCase()
            : null,
          ...(body.customPricing ? { customPricing: body.customPricing } : {}),
          ...(body.limitOverrides
            ? { limitOverrides: body.limitOverrides }
            : {}),
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
          assignedBy: req.user._id,
        },
      },
      { upsert: true, new: true },
    );

    hotel.subscriptionStartDate = startDate;
    hotel.subscriptionEndDate = endDate;
    hotel.planCode = sub.pmsPlanCode || sub.posPlanCode || null;
    if (status === "SUSPENDED" || status === "CANCELLED") {
      hotel.status = "INACTIVE";
    } else if (status === "ACTIVE" || status === "TRIAL") {
      hotel.status = "ACTIVE";
    }
    await hotel.save();

    // If activationMode is CASHFREE_CHECKOUT, create a pending invoice for Sub-Admin to pay
    let pendingInvoice = null;
    if (status === "PENDING_PAYMENT") {
      // Reuse an existing payable invoice so repeated admin saves cannot
      // create duplicate Cashfree orders/amounts for the same hotel.
      pendingInvoice = await SubscriptionInvoice.findOne({
        hotelId,
        status: "PENDING",
      }).lean();
      if (pendingInvoice) {
        const entitlements = await getHotelEntitlements(hotelId);
        return res.json({ subscription: sub, entitlements, pendingInvoice });
      }

      const quote = await calculateSubscriptionQuote({
        pmsPlanCode: sub.pmsPlanCode,
        posPlanCode: sub.posPlanCode,
        posOutletCount: sub.posOutletCount,
        billingCycle: sub.billingCycle,
        offerCode: sub.appliedOfferCode,
        customPricing: sub.customPricing,
      });

      const deviceSummary = (sub.customPricing?.includedDevices || [])
        .map(
          (d) => `${d.name}${d.model ? ` (${d.model})` : ""} × ${d.quantity}`,
        )
        .join(", ");

      pendingInvoice = await SubscriptionInvoice.create({
        invoiceNumber: await generateSubscriptionInvoiceNumber(),
        hotelId,
        subscriptionId: sub._id,
        pmsPlanCode: sub.pmsPlanCode,
        posPlanCode: sub.posPlanCode,
        posOutletCount: sub.posOutletCount,
        billingCycle: sub.billingCycle,
        lineItems: quote.lineItems,
        subtotal: quote.subtotal,
        discountAmount: quote.discountAmount,
        offerCode: quote.offerCode,
        gstPercent: quote.gstPercent,
        gstAmount: quote.gstAmount,
        totalAmount: quote.totalAmount,
        gateway: "CASHFREE",
        status: "PENDING",
        periodStart: startDate,
        periodEnd: endDate,
        deviceSummary,
      });
    }

    const entitlements = await getHotelEntitlements(hotelId);
    res.json({ subscription: sub, entitlements, pendingInvoice });
  } catch (err) {
    next(err);
  }
}

export async function cancelQueuedDowngrade(req, res, next) {
  try {
    const hotelId = req.params.hotelId || req.user?.hotelId;
    if (!hotelId) {
      return res.status(400).json({ message: "hotelId is required" });
    }
    const sub = await HotelSubscription.findOneAndUpdate(
      { hotelId },
      { $unset: { queuedPlan: 1 } },
      { new: true },
    ).lean();
    if (!sub)
      return res.status(404).json({ message: "Subscription not found" });
    res.json({ message: "Queued downgrade cancelled", subscription: sub });
  } catch (err) {
    next(err);
  }
}

export async function listHotelInvoices(req, res, next) {
  try {
    const { hotelId } = req.params;
    const hotel = await Hotel.findById(hotelId).select("name hotelCode").lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });
    const invoices = await SubscriptionInvoice.find({ hotelId })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ invoices, hotel });
  } catch (err) {
    next(err);
  }
}

export async function createHotelPaymentLink(req, res, next) {
  try {
    const { hotelId } = req.params;
    const hotel = await Hotel.findById(hotelId).lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });

    const { invoice, cfOrder, cfConfig } = await buildCashfreeCheckout({
      hotel,
      user: req.user,
      body: req.validated.body,
    });

    const host =
      cfConfig.env === "production"
        ? "https://api.cashfree.com"
        : "https://sandbox.cashfree.com";
    const paymentUrl = `${host}/pg/view/gateway/session_${cfOrder.payment_session_id}`;

    res.json({
      invoice,
      paymentUrl,
      paymentSessionId: cfOrder.payment_session_id,
      orderId: cfOrder.order_id,
      environment: cfConfig.env,
      message: `Payment link generated for ${hotel.name}. The subscription activates automatically once payment succeeds.`,
    });
  } catch (err) {
    next(err);
  }
}

export async function markHotelSubscriptionPaid(req, res, next) {
  try {
    const { hotelId } = req.params;
    const hotel = await Hotel.findById(hotelId).lean();
    if (!hotel) return res.status(404).json({ message: "Hotel not found" });

    const { transactionId, paymentMode, notes, amount } = req.validated.body;
    const invoice = await SubscriptionInvoice.findOne({
      hotelId,
      status: "PENDING",
    }).sort({ createdAt: -1 });

    if (!invoice) {
      return res.status(404).json({
        message:
          "No pending subscription invoice found. Generate a payment link or save the subscription first.",
      });
    }

    invoice.gateway = "OFFLINE";
    invoice.cfPaymentId = transactionId;
    if (amount !== undefined) invoice.totalAmount = amount;
    invoice.notes = [
      invoice.notes,
      `Recorded offline by Super Admin (${req.user.name || req.user.username || "admin"})`,
      `Mode: ${paymentMode}`,
      notes,
    ]
      .filter(Boolean)
      .join(" | ");
    await invoice.save();

    await activatePaidInvoice(invoice, transactionId);
    const subscription = await HotelSubscription.findOne({ hotelId }).lean();

    res.json({
      invoice,
      subscription,
      message: `Payment recorded offline by Super Admin (Ref: ${transactionId}). Subscription activated.`,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllInvoices(req, res, next) {
  try {
    const invoices = await SubscriptionInvoice.find()
      .populate("hotelId", "name hotelCode email")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ invoices });
  } catch (err) {
    next(err);
  }
}
