import express from "express";
import { validate } from "#/shared/middleware/validate.middleware.js";
import { createRateLimiter } from "#/shared/middleware/rateLimiter.middleware.js";
import {
  onboardingCheckoutBodySchema,
  onboardingQuoteBodySchema,
  onboardingTokenParamsSchema,
  onboardingVerifyBodySchema,
} from "../schemas.js";
import * as ctrl from "../controllers/onboarding.controller.js";

const router = express.Router();

const quoteLimiter = createRateLimiter({
  prefix: "onboarding-quote",
  windowMs: 60 * 1000,
  max: 30,
});

const checkoutLimiter = createRateLimiter({
  prefix: "onboarding-checkout",
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: "Too many checkout attempts. Please try again later.",
});

const tokenLimiter = createRateLimiter({
  prefix: "onboarding-token",
  windowMs: 60 * 1000,
  max: 60,
});

router.post(
  "/quote",
  quoteLimiter,
  validate({ body: onboardingQuoteBodySchema }),
  ctrl.getQuote,
);
router.post(
  "/checkout",
  checkoutLimiter,
  validate({ body: onboardingCheckoutBodySchema }),
  ctrl.startCheckout,
);
router.get(
  "/checkout/:token",
  tokenLimiter,
  validate({ params: onboardingTokenParamsSchema }),
  ctrl.getCheckoutStatus,
);
router.post(
  "/checkout/:token/verify",
  tokenLimiter,
  validate({
    params: onboardingTokenParamsSchema,
    body: onboardingVerifyBodySchema,
  }),
  ctrl.verifyPayment,
);
router.post(
  "/checkout/:token/retry",
  checkoutLimiter,
  validate({ params: onboardingTokenParamsSchema }),
  ctrl.retryCheckout,
);
router.post(
  "/checkout/:token/cancel",
  tokenLimiter,
  validate({ params: onboardingTokenParamsSchema }),
  ctrl.cancelCheckout,
);

export default router;
