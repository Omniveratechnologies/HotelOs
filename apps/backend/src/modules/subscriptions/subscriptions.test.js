import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

// Ensure JWT_SECRET is set before importing encryption/env modules
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests_32chars";
process.env.MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/hotelos_test";

const { verifyCashfreeWebhookSignature } = await import("#/config/cashfree.js");
const { DEFAULT_SUBSCRIPTION_PLANS } =
  await import("./services/planSeeder.service.js");
const { createPlanBodySchema } = await import("./schemas.js");
const { FEATURE_KEYS, FEATURE_CATALOG } =
  await import("./constants/planFeatures.js");
const { preparePaymentSettingsForSave, sanitizePaymentSettingsForClient } =
  await import("#/modules/billing/services/paymentGateway.service.js");
const { onboardingCheckoutBodySchema, onboardingQuoteBodySchema } =
  await import("#/modules/onboarding/schemas.js");
const { publicCheckout } =
  await import("#/modules/onboarding/services/onboarding.service.js");
const { ONBOARDING_REASON, ONBOARDING_STATUS } =
  await import("#/modules/onboarding/constants.js");
const { onlySuppliedFields } =
  await import("./controllers/subscription.controller.js");

test("DEFAULT_SUBSCRIPTION_PLANS matches rate card prices and limits", () => {
  const byCode = Object.fromEntries(
    DEFAULT_SUBSCRIPTION_PLANS.map((p) => [p.code, p]),
  );

  assert.equal(byCode.HOTELOS_PMS_STARTER.monthlyPrice, 4999);
  assert.equal(byCode.HOTELOS_PMS_STARTER.annualDiscountPercent, 20);
  assert.equal(byCode.HOTELOS_PMS_STARTER.limits.maxRooms, 25);
  assert.equal(byCode.HOTELOS_PMS_STARTER.devicesIncluded, false);

  assert.equal(byCode.HOTELOS_PMS_GROWTH.monthlyPrice, 7999);
  assert.equal(byCode.HOTELOS_PMS_GROWTH.limits.maxRooms, 100);
  assert.equal(byCode.HOTELOS_PMS_GROWTH.devicesIncluded, false);

  assert.equal(byCode.HOTELOS_PMS_ENTERPRISE.monthlyPrice, 14999);
  assert.equal(byCode.HOTELOS_PMS_ENTERPRISE.limits.maxRooms, null);
  assert.equal(byCode.HOTELOS_PMS_ENTERPRISE.devicesIncluded, false);

  assert.equal(byCode.HOTELOS_POS.monthlyPrice, 2999);
  assert.equal(byCode.HOTELOS_POS.isPerOutlet, true);
  assert.equal(byCode.HOTELOS_POS.devicesIncluded, false);

  assert.equal(byCode.NEXUS_PMS.pricingModel, "CUSTOM");
  assert.equal(byCode.NEXUS_PMS.devicesIncluded, true);
  assert.equal(byCode.NEXUS_POS.pricingModel, "CUSTOM");
  assert.equal(byCode.NEXUS_POS.devicesIncluded, true);
});

test("POS-only plan excludes front-desk capabilities and Nexus includes them", () => {
  const byCode = Object.fromEntries(
    DEFAULT_SUBSCRIPTION_PLANS.map((p) => [p.code, p]),
  );
  const excluded = [
    "receptionist_access",
    "reservations",
    "guest_crm",
    "inventory",
    "room_management",
  ];
  for (const key of excluded) {
    assert.equal(byCode.HOTELOS_POS.features.includes(key), false, key);
  }
  for (const key of excluded) {
    assert.equal(byCode.NEXUS_POS.features.includes(key), true, key);
    assert.equal(byCode.NEXUS_PMS.features.includes(key), true, key);
  }
  assert.equal(
    byCode.HOTELOS_PMS_STARTER.features.includes("receptionist_access"),
    true,
  );
});

test("feature catalog covers every canonical key and plan schemas reject unknown keys", () => {
  const catalogKeys = FEATURE_CATALOG.flatMap((group) =>
    group.features.map((feature) => feature.key),
  );
  assert.deepEqual([...catalogKeys].sort(), [...FEATURE_KEYS].sort());
  assert.equal(new Set(catalogKeys).size, catalogKeys.length);

  const base = {
    code: "TEST_PLAN",
    name: "Test Plan",
    family: "HOTELOS",
    businessType: "HOTEL",
    pricingModel: "FIXED",
    monthlyPrice: 100,
    features: ["channel_manager", "pos_access"],
  };
  assert.equal(createPlanBodySchema.safeParse(base).success, true);

  for (const invalid of ["channel manager", "ChannelManager", "pos-access"]) {
    const result = createPlanBodySchema.safeParse({
      ...base,
      features: [invalid],
    });
    assert.equal(result.success, false, `${invalid} should be rejected`);
  }
});

test("onboarding schemas enforce strong passwords, terms and HOTELOS cart shape", () => {
  const property = {
    businessType: "HOTEL",
    name: "Test Property",
    email: "property@example.com",
    plans: [{ planCode: "HOTELOS_PMS_STARTER", outletCount: 1 }],
  };
  const base = {
    billingCycle: "MONTHLY",
    properties: [property],
  };
  assert.equal(onboardingQuoteBodySchema.safeParse(base).success, true);

  const checkout = {
    ...base,
    owner: {
      name: "Owner",
      email: "owner@example.com",
      username: "owner.test",
      password: "StrongPass123!",
      confirmPassword: "StrongPass123!",
    },
    acceptTerms: true,
  };
  assert.equal(onboardingCheckoutBodySchema.safeParse(checkout).success, true);

  assert.equal(
    onboardingCheckoutBodySchema.safeParse({
      ...checkout,
      acceptTerms: false,
    }).success,
    false,
  );
  assert.equal(
    onboardingCheckoutBodySchema.safeParse({
      ...checkout,
      owner: { ...checkout.owner, password: "weak", confirmPassword: "weak" },
    }).success,
    false,
  );
  assert.equal(
    onboardingCheckoutBodySchema.safeParse({
      ...checkout,
      owner: { ...checkout.owner, confirmPassword: "Different123!" },
    }).success,
    false,
  );
  assert.equal(
    onboardingQuoteBodySchema.safeParse({
      ...base,
      properties: [{ ...property, plans: [] }],
    }).success,
    false,
  );
});

test("checkout status becomes EXPIRED dynamically when its session has lapsed", () => {
  const record = {
    token: "a".repeat(64),
    status: ONBOARDING_STATUS.PENDING,
    reason: "",
    expiresAt: new Date(Date.now() - 1000),
    billingCycle: "MONTHLY",
    offerCode: null,
    owner: { name: "Owner", email: "owner@example.com", username: "owner" },
    properties: [],
    quote: {},
    attempts: 1,
    lastGatewayStatus: null,
  };
  const view = publicCheckout(record);
  assert.equal(view.status, ONBOARDING_STATUS.EXPIRED);
  assert.equal(view.reason, ONBOARDING_REASON.EXPIRED);
});

test("partial plan updates never persist Zod defaults for omitted fields", () => {
  const validated = {
    monthlyPrice: 0, // Zod default applied because the key was absent
    annualDiscountPercent: 0,
    features: [],
    graceDays: 7,
  };
  const raw = { graceDays: 7 };
  assert.deepEqual(onlySuppliedFields(validated, raw), { graceDays: 7 });
});

test("verifyCashfreeWebhookSignature validates HMAC-SHA256 base64 signature", () => {
  const secret = "cfsk_test_webhook_secret";
  const timestamp = "1700000000";
  const rawBody = JSON.stringify({ data: { order: { order_id: "sub_123" } } });
  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}${rawBody}`)
    .digest("base64");

  assert.equal(
    verifyCashfreeWebhookSignature({
      rawBody,
      timestamp,
      signature: validSig,
      secretKey: secret,
    }),
    true,
  );

  assert.equal(
    verifyCashfreeWebhookSignature({
      rawBody,
      timestamp,
      signature: "invalid_sig",
      secretKey: secret,
    }),
    false,
  );
});

test("preparePaymentSettingsForSave encrypts secrets and sanitizePaymentSettingsForClient masks them", () => {
  const saved = preparePaymentSettingsForSave({
    gateway: "CASHFREE",
    cashfreeAppId: "TEST_APP_123",
    cashfreeSecretKey: "cfsk_secret_xyz",
    cashfreeEnv: "sandbox",
  });

  assert.equal(saved.gateway, "CASHFREE");
  assert.equal(saved.cashfreeSecretKey, undefined);
  assert.ok(saved.cashfreeSecretKeyEncrypted);
  assert.notEqual(saved.cashfreeSecretKeyEncrypted, "cfsk_secret_xyz");

  const sanitized = sanitizePaymentSettingsForClient(saved);
  assert.equal(sanitized.hasCashfreeSecret, true);
  assert.equal(sanitized.cashfreeSecretKey, "••••••••");
  assert.equal(sanitized.cashfreeSecretKeyEncrypted, undefined);
});
