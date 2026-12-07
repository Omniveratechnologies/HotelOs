import crypto from "node:crypto";
import { Cashfree, CFEnvironment } from "cashfree-pg";
import { env } from "#/config/env.js";
import { getEffectivePlatformCashfreeConfig } from "#/config/platformGateway.js";

/**
 * Create a Cashfree SDK v6 client for either platform SaaS or per-hotel credentials.
 */
export function createCashfreeClient({
  appId,
  secretKey,
  cfEnv = "sandbox",
  apiVersion = env.cashfree.apiVersion || "2026-01-01",
}) {
  const cfEnvironment =
    cfEnv === "production" ? CFEnvironment.PRODUCTION : CFEnvironment.SANDBOX;
  const client = new Cashfree(cfEnvironment, appId, secretKey);
  client.XApiVersion = apiVersion;
  return client;
}

/**
 * Resolve global Cashfree credentials for platform SaaS subscription billing.
 */
export function getPlatformCashfreeConfig() {
  const {
    appId,
    secretKey,
    env: cfEnv,
    webhookSecret,
    apiVersion,
  } = getEffectivePlatformCashfreeConfig();
  if (
    !appId ||
    !secretKey ||
    appId === "your_cashfree_app_id" ||
    secretKey === "your_cashfree_secret_key"
  ) {
    const err = new Error(
      "Cashfree is not configured. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY in .env.",
    );
    err.code = "CASHFREE_NOT_CONFIGURED";
    throw err;
  }
  return { appId, secretKey, env: cfEnv, webhookSecret, apiVersion };
}

/**
 * Create a Cashfree PG order using the official cashfree-pg Node SDK.
 */
export async function createCashfreeOrder({
  appId,
  secretKey,
  cfEnv = "sandbox",
  apiVersion = env.cashfree.apiVersion || "2026-01-01",
  orderId,
  orderAmount,
  orderCurrency = "INR",
  customerDetails,
  orderMeta = {},
  orderNote,
  orderTags,
}) {
  const client = createCashfreeClient({ appId, secretKey, cfEnv, apiVersion });

  const request = {
    order_id: orderId,
    order_amount: Number(Number(orderAmount).toFixed(2)),
    order_currency: orderCurrency,
    customer_details: {
      customer_id: String(customerDetails.customerId),
      customer_name: customerDetails.customerName || "HotelOS Customer",
      customer_email: customerDetails.customerEmail || "billing@hotelos.in",
      customer_phone: normalizeIndianPhone(customerDetails.customerPhone),
    },
    ...(Object.keys(orderMeta).length > 0 ? { order_meta: orderMeta } : {}),
    ...(orderNote ? { order_note: orderNote } : {}),
    ...(orderTags ? { order_tags: orderTags } : {}),
  };

  try {
    const response = await client.PGCreateOrder(request);
    return response.data;
  } catch (error) {
    const errData = error?.response?.data || {};
    const err = new Error(
      errData.message || error.message || "Cashfree order creation failed",
    );
    err.code = errData.code || "CASHFREE_API_ERROR";
    err.statusCode = error?.response?.status || 502;
    err.details = errData;
    throw err;
  }
}

/**
 * Fetch a Cashfree PG order status and payments via cashfree-pg SDK.
 */
export async function fetchCashfreeOrder({
  appId,
  secretKey,
  cfEnv = "sandbox",
  apiVersion = env.cashfree.apiVersion || "2026-01-01",
  orderId,
}) {
  const client = createCashfreeClient({ appId, secretKey, cfEnv, apiVersion });

  try {
    const [orderRes, paymentsRes] = await Promise.all([
      client.PGFetchOrder(orderId),
      client.PGOrderFetchPayments(orderId).catch(() => ({ data: [] })),
    ]);

    const orderData = orderRes.data || {};
    const payments = Array.isArray(paymentsRes.data) ? paymentsRes.data : [];
    const successfulPayment =
      payments.find((p) => p.payment_status === "SUCCESS") ||
      payments[0] ||
      null;

    return {
      order: orderData,
      payments,
      successfulPayment,
      isPaid:
        orderData.order_status === "PAID" ||
        successfulPayment?.payment_status === "SUCCESS",
    };
  } catch (error) {
    const errData = error?.response?.data || {};
    const err = new Error(
      errData.message || error.message || "Cashfree order lookup failed",
    );
    err.code = errData.code || "CASHFREE_API_ERROR";
    err.statusCode = error?.response?.status || 502;
    throw err;
  }
}

/**
 * Verify Cashfree webhook HMAC-SHA256 signature.
 */
export function verifyCashfreeWebhookSignature({
  rawBody,
  timestamp,
  signature,
  secretKey,
}) {
  if (!rawBody || !timestamp || !signature || !secretKey) {
    return false;
  }
  const bodyStr = Buffer.isBuffer(rawBody)
    ? rawBody.toString("utf8")
    : String(rawBody);
  const signedPayload = `${timestamp}${bodyStr}`;
  const expected = crypto
    .createHmac("sha256", secretKey)
    .update(signedPayload)
    .digest("base64");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(signature), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function normalizeIndianPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return "9999999999";
}
