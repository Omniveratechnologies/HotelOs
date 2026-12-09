import OnboardingCheckout from "../models/OnboardingCheckout.js";
import {
  applyGatewayStatus,
  buildOnboardingQuote,
  createAbandonedLead,
  createOnboardingCheckout,
  handleOnboardingWebhook,
  publicCheckout,
  retryOnboardingCheckout,
  verifyOnboardingPayment,
} from "../services/onboarding.service.js";
import { ONBOARDING_STATUS } from "../constants.js";
import logger from "#/utils/logger.js";

function findCheckout(token) {
  return OnboardingCheckout.findOne({ token });
}

async function captureLeadOnce(checkout) {
  if (checkout.leadCreated || checkout.provisioningComplete) return;
  if (
    ![
      ONBOARDING_STATUS.FAILED,
      ONBOARDING_STATUS.CANCELLED,
      ONBOARDING_STATUS.EXPIRED,
    ].includes(checkout.status)
  ) {
    return;
  }
  try {
    await createAbandonedLead(checkout);
    await OnboardingCheckout.updateOne(
      { _id: checkout._id },
      { $set: { leadCreated: true } },
    );
  } catch (err) {
    logger.warn(
      { err: err.message },
      "Could not capture abandoned checkout lead",
    );
  }
}

export async function getQuote(req, res, next) {
  try {
    const quote = await buildOnboardingQuote(req.validated.body);
    res.json({ quote });
  } catch (err) {
    next(err);
  }
}

export async function startCheckout(req, res, next) {
  try {
    const result = await createOnboardingCheckout(req.validated.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getCheckoutStatus(req, res, next) {
  try {
    const checkout = await findCheckout(req.validated.params.token);
    if (!checkout)
      return res.status(404).json({ message: "Checkout not found" });
    res.json(publicCheckout(checkout));
  } catch (err) {
    next(err);
  }
}

export async function verifyPayment(req, res, next) {
  try {
    const checkout = await findCheckout(req.validated.params.token);
    if (!checkout)
      return res.status(404).json({ message: "Checkout not found" });
    if (checkout.cfOrderId !== req.validated.body.cfOrderId) {
      return res
        .status(400)
        .json({ message: "Order does not belong to this checkout" });
    }
    const updated = await verifyOnboardingPayment(checkout);
    await captureLeadOnce(updated);
    res.json(publicCheckout(updated));
  } catch (err) {
    next(err);
  }
}

export async function retryCheckout(req, res, next) {
  try {
    const result = await retryOnboardingCheckout(req.validated.params.token);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function cancelCheckout(req, res, next) {
  try {
    const checkout = await findCheckout(req.validated.params.token);
    if (!checkout)
      return res.status(404).json({ message: "Checkout not found" });
    if (
      checkout.status === ONBOARDING_STATUS.PAID ||
      checkout.provisioningComplete
    ) {
      return res
        .status(409)
        .json({ message: "A completed checkout cannot be cancelled" });
    }
    const updated = await applyGatewayStatus(checkout, "CANCELLED", null);
    await captureLeadOnce(updated);
    res.json(publicCheckout(updated));
  } catch (err) {
    next(err);
  }
}

export async function handleWebhook(req, res, next) {
  try {
    const payload = Buffer.isBuffer(req.body)
      ? JSON.parse(req.body.toString("utf8"))
      : req.body;
    const handled = await handleOnboardingWebhook(payload);
    if (!handled) {
      return res.status(400).json({ message: "Unrecognized webhook payload" });
    }
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
}
