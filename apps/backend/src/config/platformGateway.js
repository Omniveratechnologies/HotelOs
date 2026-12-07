import PlatformPaymentSettings from "#/modules/billing/models/PlatformPaymentSettings.js";
import { encrypt, decrypt } from "#/shared/services/encryption.service.js";
import { env } from "#/config/env.js";

const MASK = "••••••••";
let cached = null;

function safeDecrypt(value) {
  if (!value) return "";
  try {
    return decrypt(value);
  } catch {
    return "";
  }
}

function sanitize(record, envConfig) {
  const source = record || {};
  const hasSecret = Boolean(
    source.cashfreeSecretKeyEncrypted || envConfig.secretKey,
  );
  const hasWebhookSecret = Boolean(
    source.cashfreeWebhookSecretEncrypted || envConfig.webhookSecret,
  );
  return {
    key: "CASHFREE",
    cashfreeAppId: source.cashfreeAppId || envConfig.appId || "",
    cashfreeEnv: source.cashfreeEnv || envConfig.env || "sandbox",
    cashfreeApiVersion:
      source.cashfreeApiVersion || envConfig.apiVersion || "2026-01-01",
    hasCashfreeSecret: hasSecret,
    cashfreeSecretKey: hasSecret ? MASK : "",
    hasWebhookSecret,
    cashfreeWebhookSecret: hasWebhookSecret ? MASK : "",
    lastTestedAt: source.lastTestedAt || null,
    lastTestResult: source.lastTestResult || "",
    source: record ? "database" : "environment",
  };
}

export async function loadPlatformGatewayConfig() {
  const record = await PlatformPaymentSettings.findOne({
    key: "CASHFREE",
  }).lean();
  cached = {
    record,
    public: sanitize(record, env.cashfree),
  };
  return cached.public;
}

export function getCachedPlatformGateway() {
  return cached?.public || sanitize(null, env.cashfree);
}

/** Effective secret-bearing configuration used by all platform payment flows. */
export function getEffectivePlatformCashfreeConfig() {
  const r = cached?.record;
  const e = env.cashfree;
  return {
    appId: r?.cashfreeAppId || e.appId,
    secretKey: safeDecrypt(r?.cashfreeSecretKeyEncrypted) || e.secretKey,
    webhookSecret:
      safeDecrypt(r?.cashfreeWebhookSecretEncrypted) || e.webhookSecret,
    env: r?.cashfreeEnv || e.env || "sandbox",
    apiVersion: r?.cashfreeApiVersion || e.apiVersion || "2026-01-01",
  };
}

export async function savePlatformGatewaySettings(input) {
  const current =
    (await PlatformPaymentSettings.findOne({ key: "CASHFREE" }).lean()) || {};
  const next = {
    key: "CASHFREE",
    cashfreeAppId:
      input.cashfreeAppId !== undefined
        ? String(input.cashfreeAppId || "").trim()
        : current.cashfreeAppId || "",
    cashfreeEnv:
      input.cashfreeEnv !== undefined
        ? input.cashfreeEnv === "production"
          ? "production"
          : "sandbox"
        : current.cashfreeEnv || "sandbox",
    cashfreeApiVersion:
      input.cashfreeApiVersion !== undefined
        ? String(input.cashfreeApiVersion || "").trim()
        : current.cashfreeApiVersion || "",
    cashfreeSecretKeyEncrypted: current.cashfreeSecretKeyEncrypted || "",
    cashfreeWebhookSecretEncrypted:
      current.cashfreeWebhookSecretEncrypted || "",
  };
  if (
    input.cashfreeSecretKey !== undefined &&
    input.cashfreeSecretKey !== MASK
  ) {
    const value = String(input.cashfreeSecretKey || "").trim();
    next.cashfreeSecretKeyEncrypted = value ? encrypt(value) : "";
  }
  if (
    input.cashfreeWebhookSecret !== undefined &&
    input.cashfreeWebhookSecret !== MASK
  ) {
    const value = String(input.cashfreeWebhookSecret || "").trim();
    next.cashfreeWebhookSecretEncrypted = value ? encrypt(value) : "";
  }
  const saved = await PlatformPaymentSettings.findOneAndUpdate(
    { key: "CASHFREE" },
    { $set: next },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  return loadPlatformGatewayConfig().then(() => sanitize(saved, env.cashfree));
}

export async function recordGatewayTest({ ok, message }) {
  await PlatformPaymentSettings.updateOne(
    { key: "CASHFREE" },
    {
      $set: {
        lastTestedAt: new Date(),
        lastTestResult: `${ok ? "PASS" : "FAIL"}: ${message}`.slice(0, 300),
      },
    },
  );
  return loadPlatformGatewayConfig();
}
