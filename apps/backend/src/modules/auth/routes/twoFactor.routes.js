import express from "express";
import rateLimit from "express-rate-limit";
import {
  getTwoFactorSetupInfo,
  setupTwoFactor,
  verifyTwoFactorSetup,
  getTwoFactorStatus,
  disableTwoFactor,
  regenerateBackupCodes,
  verifyTwoFactorLogin,
} from "../controllers/twoFactor.controller.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  setupTwoFactorBodySchema,
  verifyTwoFactorSetupBodySchema,
  disableTwoFactorBodySchema,
  regenerateBackupCodesBodySchema,
  verifyTwoFactorLoginBodySchema,
} from "../schemas/twoFactor.schemas.js";

const router = express.Router();

// The 2FA verify endpoint is public and receives a TOTP/backup code — it must
// be throttled independently of the password login limiter.
const twoFactorLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) =>
    `${req.ip}:${String(req.body?.userId || "")
      .trim()
      .toLowerCase()}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many 2FA attempts, try again later",
  },
  skip: (req) =>
    process.env.NODE_ENV === "test" &&
    req.headers["x-test-rate-limit"] !== "true",
});

// =====================================================
// 2FA LOGIN VERIFICATION (public - used during login flow)
// =====================================================
router.post(
  "/verify-login",
  twoFactorLoginLimiter,
  validate({ body: verifyTwoFactorLoginBodySchema }),
  verifyTwoFactorLogin,
);

// All subsequent routes require authentication
router.use(authenticate);

// =====================================================
// 2FA SETUP INFO (public info about setup process)
// =====================================================
router.get("/setup-info", getTwoFactorSetupInfo);

// =====================================================
// 2FA STATUS
// =====================================================
router.get("/status", getTwoFactorStatus);

// =====================================================
// 2FA SETUP FLOW
// =====================================================

// Initiate 2FA setup - returns secret, QR code, backup codes
router.post(
  "/setup",
  validate({ body: setupTwoFactorBodySchema }),
  setupTwoFactor,
);

// Verify token to complete 2FA setup
router.post(
  "/setup/verify",
  validate({ body: verifyTwoFactorSetupBodySchema }),
  verifyTwoFactorSetup,
);

// =====================================================
// 2FA MANAGEMENT
// =====================================================

// Disable 2FA (requires password + token/backup code)
router.post(
  "/disable",
  validate({ body: disableTwoFactorBodySchema }),
  disableTwoFactor,
);

// Regenerate backup codes (requires password + token/backup code)
router.post(
  "/backup-codes/regenerate",
  validate({ body: regenerateBackupCodesBodySchema }),
  regenerateBackupCodes,
);

export default router;
