import crypto from "node:crypto";
import Razorpay from "razorpay";
import BillingSettings from "../models/BillingSettings.js";
import { encrypt, decrypt } from "#/shared/services/encryption.service.js";
import { createCashfreeOrder, fetchCashfreeOrder } from "#/config/cashfree.js";
import logger from "#/utils/logger.js";

const MASKED_PLACEHOLDER = "••••••••";

function safeDecrypt(value) {
  if (!value || typeof value !== "string") return "";
  try {
    return decrypt(value);
  } catch {
    return value;
  }
}

/**
 * Normalize and encrypt per-hotel payment gateway secrets before persisting to BillingSettings.
 */
export function preparePaymentSettingsForSave(incoming = {}, existing = {}) {
  const gateway = normalizeGateway(
    incoming.gateway ?? existing.gateway ?? "NONE",
  );

  // Callers must never be able to write pre-encrypted secret fields directly.
  const {
    cashfreeSecretKeyEncrypted: _cashfreeSecretKeyEncrypted,
    razorpayKeySecretEncrypted: _razorpayKeySecretEncrypted,
    ...safeIncoming
  } = incoming || {};
  const next = {
    ...existing,
    ...safeIncoming,
    gateway,
  };

  // Cashfree credentials
  if (incoming.cashfreeAppId !== undefined) {
    next.cashfreeAppId = String(incoming.cashfreeAppId || "").trim();
  }
  if (
    incoming.cashfreeSecretKey !== undefined &&
    incoming.cashfreeSecretKey !== MASKED_PLACEHOLDER
  ) {
    const raw = String(incoming.cashfreeSecretKey || "").trim();
    next.cashfreeSecretKeyEncrypted = raw ? encrypt(raw) : "";
    delete next.cashfreeSecretKey;
  } else {
    delete next.cashfreeSecretKey;
  }
  if (incoming.cashfreeEnv !== undefined) {
    next.cashfreeEnv =
      incoming.cashfreeEnv === "production" ? "production" : "sandbox";
  }

  // Razorpay credentials
  if (incoming.razorpayKeyId !== undefined) {
    next.razorpayKeyId = String(incoming.razorpayKeyId || "").trim();
  }
  if (
    incoming.razorpayKeySecret !== undefined &&
    incoming.razorpayKeySecret !== MASKED_PLACEHOLDER
  ) {
    const raw = String(incoming.razorpayKeySecret || "").trim();
    next.razorpayKeySecretEncrypted = raw ? encrypt(raw) : "";
    delete next.razorpayKeySecret;
  } else {
    delete next.razorpayKeySecret;
  }

  return next;
}

/**
 * Strip encrypted secrets and return safe masked flags for admin UIs.
 */
export function sanitizePaymentSettingsForClient(paymentSettings = {}) {
  const gateway = normalizeGateway(paymentSettings.gateway);
  const hasCashfreeSecret = Boolean(paymentSettings.cashfreeSecretKeyEncrypted);
  const hasRazorpaySecret = Boolean(paymentSettings.razorpayKeySecretEncrypted);

  const sanitized = {
    ...paymentSettings,
    gateway,
    cashfreeAppId: paymentSettings.cashfreeAppId || "",
    cashfreeEnv:
      paymentSettings.cashfreeEnv === "production" ? "production" : "sandbox",
    hasCashfreeSecret,
    cashfreeSecretKey: hasCashfreeSecret ? MASKED_PLACEHOLDER : "",
    razorpayKeyId: paymentSettings.razorpayKeyId || "",
    hasRazorpaySecret,
    razorpayKeySecret: hasRazorpaySecret ? MASKED_PLACEHOLDER : "",
  };

  delete sanitized.cashfreeSecretKeyEncrypted;
  delete sanitized.razorpayKeySecretEncrypted;
  return sanitized;
}

export function normalizeGateway(val) {
  const upper = String(val || "NONE")
    .trim()
    .toUpperCase();
  if (upper === "CASHFREE") return "CASHFREE";
  if (upper === "RAZORPAY") return "RAZORPAY";
  return "NONE";
}

/**
 * Load decrypted per-hotel payment gateway credentials.
 */
export async function getHotelGatewayConfig(hotelId) {
  const settings = await BillingSettings.findOne({ hotelId }).lean();
  const ps = settings?.paymentSettings || {};
  const gateway = normalizeGateway(ps.gateway);

  if (gateway === "CASHFREE") {
    const appId = String(ps.cashfreeAppId || "").trim();
    const secretKey = safeDecrypt(ps.cashfreeSecretKeyEncrypted);
    if (!appId || !secretKey) {
      return { gateway: "NONE", configured: false };
    }
    return {
      gateway: "CASHFREE",
      configured: true,
      appId,
      secretKey,
      cfEnv: ps.cashfreeEnv === "production" ? "production" : "sandbox",
    };
  }

  if (gateway === "RAZORPAY") {
    const keyId = String(ps.razorpayKeyId || "").trim();
    const keySecret = safeDecrypt(ps.razorpayKeySecretEncrypted);
    if (!keyId || !keySecret) {
      return { gateway: "NONE", configured: false };
    }
    return {
      gateway: "RAZORPAY",
      configured: true,
      keyId,
      keySecret,
    };
  }

  return { gateway: "NONE", configured: false };
}

/**
 * Safe public payment configuration for Guest & Table-Order apps.
 * Never exposes secret keys.
 */
export async function getPublicPaymentConfig(hotelId) {
  const config = await getHotelGatewayConfig(hotelId);
  if (!config.configured || config.gateway === "NONE") {
    return {
      onlinePaymentEnabled: false,
      gateway: null,
    };
  }

  if (config.gateway === "CASHFREE") {
    return {
      onlinePaymentEnabled: true,
      gateway: "CASHFREE",
      environment: config.cfEnv,
    };
  }

  return {
    onlinePaymentEnabled: true,
    gateway: "RAZORPAY",
    keyId: config.keyId,
  };
}

/**
 * Create an online payment order using the hotel's configured gateway.
 */
export async function createHotelPaymentOrder({
  hotelId,
  orderId,
  amount,
  currency = "INR",
  receipt,
  customerDetails,
  returnUrl,
  notifyUrl,
}) {
  const config = await getHotelGatewayConfig(hotelId);
  if (!config.configured || config.gateway === "NONE") {
    const err = new Error(
      "Online payment is not configured for this property. Please pay at desk or choose Cash/Pay Later.",
    );
    err.code = "ONLINE_PAYMENT_NOT_CONFIGURED";
    err.statusCode = 400;
    throw err;
  }

  if (config.gateway === "CASHFREE") {
    const cfOrderId = `ord_${String(orderId)}_${Date.now()}`;
    const cfOrder = await createCashfreeOrder({
      appId: config.appId,
      secretKey: config.secretKey,
      cfEnv: config.cfEnv,
      orderId: cfOrderId,
      orderAmount: amount,
      orderCurrency: currency,
      customerDetails,
      orderMeta: {
        ...(returnUrl ? { return_url: returnUrl } : {}),
        ...(notifyUrl ? { notify_url: notifyUrl } : {}),
      },
      orderNote: receipt,
    });

    return {
      gateway: "CASHFREE",
      gatewayOrderId: cfOrder.order_id,
      paymentSessionId: cfOrder.payment_session_id,
      amount,
      currency,
      environment: config.cfEnv,
    };
  }

  // RAZORPAY (per-hotel)
  const rzp = new Razorpay({
    key_id: config.keyId,
    key_secret: config.keySecret,
  });

  const rzpOrder = await rzp.orders.create({
    amount: Math.round(Number(amount) * 100),
    currency,
    receipt,
  });

  return {
    gateway: "RAZORPAY",
    gatewayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    keyId: config.keyId,
  };
}

/**
 * Verify an online order payment using the hotel's configured gateway.
 */
export async function verifyHotelOrderPayment({
  hotelId,
  gateway,
  gatewayOrderId,
  gatewayPaymentId,
  gatewaySignature,
}) {
  const config = await getHotelGatewayConfig(hotelId);
  if (!config.configured || config.gateway !== gateway) {
    logger.warn(
      { hotelId, gateway, configuredGateway: config.gateway },
      "Gateway mismatch during payment verification",
    );
    return { verified: false, reason: "Gateway not configured or mismatched" };
  }

  if (gateway === "CASHFREE") {
    const result = await fetchCashfreeOrder({
      appId: config.appId,
      secretKey: config.secretKey,
      cfEnv: config.cfEnv,
      orderId: gatewayOrderId,
    });
    return {
      verified: Boolean(result.isPaid),
      gatewayPaymentId: result.successfulPayment?.cf_payment_id
        ? String(result.successfulPayment.cf_payment_id)
        : gatewayPaymentId || null,
      reason: result.isPaid
        ? null
        : `Cashfree order status is ${result.order?.order_status}`,
    };
  }

  if (gateway === "RAZORPAY") {
    if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
      return {
        verified: false,
        reason: "Missing Razorpay verification parameters",
      };
    }
    const expectedSignature = crypto
      .createHmac("sha256", config.keySecret)
      .update(`${gatewayOrderId}|${gatewayPaymentId}`)
      .digest("hex");

    const a = Buffer.from(expectedSignature, "utf8");
    const b = Buffer.from(String(gatewaySignature), "utf8");
    const verified = a.length === b.length && crypto.timingSafeEqual(a, b);
    return {
      verified,
      gatewayPaymentId,
      reason: verified ? null : "Invalid Razorpay signature",
    };
  }

  return { verified: false, reason: "Unsupported payment gateway" };
}
