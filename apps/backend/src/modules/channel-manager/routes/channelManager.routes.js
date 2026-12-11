import express from "express";

import { handleWebhook } from "../webhooks/webhook.controller.js";
import { handleMessageWebhook } from "../webhooks/messageWebhook.controller.js";
import { validateBasicAuth } from "../webhooks/middleware/basicAuth.middleware.js";
import {
  getChannelManagerConfig,
  updateChannelManagerConfig,
} from "../config/config.controller.js";
import {
  getLiveRates,
  updateRates,
  updateRateRestrictions,
  getLiveInventory,
  updateInventory,
  updateInventoryRestrictions,
  markNoShow,
  updateChannelMultiplier,
  sendMessageReply,
} from "../distribution/distribution.controller.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { requireFeature } from "#/shared/middleware/subscription.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  getLiveRatesQuerySchema,
  getLiveInventoryQuerySchema,
  updateRatesBodySchema,
  updateRateRestrictionsBodySchema,
  updateInventoryBodySchema,
  updateInventoryRestrictionsBodySchema,
  markNoShowBodySchema,
  channelMultiplierBodySchema,
  messageReplyBodySchema,
} from "../distribution/distribution.schemas.js";

const router = express.Router();

// Aiosell webhook endpoints — Basic Auth only, no JWT.
router.post("/webhook", validateBasicAuth, handleWebhook);
router.post("/messages", validateBasicAuth, handleMessageWebhook);

// Configuration (Super Admin)
router.get(
  "/config",
  authenticate,
  authorize("SUPER_ADMIN"),
  requireFeature("channel_manager"),
  getChannelManagerConfig,
);
router.post(
  "/config",
  authenticate,
  authorize("SUPER_ADMIN"),
  requireFeature("channel_manager"),
  updateChannelManagerConfig,
);

// Distribution: Live Rates & Inventory direct exchange with Aiosell
router.get(
  "/distribution/rates",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST"),
  requireFeature("channel_manager"),
  validate({ query: getLiveRatesQuerySchema }),
  getLiveRates,
);
router.post(
  "/distribution/rates",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST"),
  requireFeature("channel_manager"),
  validate({ body: updateRatesBodySchema }),
  updateRates,
);
router.post(
  "/distribution/rate-restrictions",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST"),
  requireFeature("channel_manager"),
  validate({ body: updateRateRestrictionsBodySchema }),
  updateRateRestrictions,
);

router.get(
  "/distribution/inventory",
  authenticate,
  authorize("SUPER_ADMIN"),
  requireFeature("channel_manager"),
  validate({ query: getLiveInventoryQuerySchema }),
  getLiveInventory,
);
router.post(
  "/distribution/inventory",
  authenticate,
  authorize("SUPER_ADMIN"),
  requireFeature("channel_manager"),
  validate({ body: updateInventoryBodySchema }),
  updateInventory,
);
router.post(
  "/distribution/inventory-restrictions",
  authenticate,
  authorize("SUPER_ADMIN"),
  requireFeature("channel_manager"),
  validate({ body: updateInventoryRestrictionsBodySchema }),
  updateInventoryRestrictions,
);

router.post(
  "/distribution/mark-noshow",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST"),
  requireFeature("channel_manager"),
  validate({ body: markNoShowBodySchema }),
  markNoShow,
);

router.post(
  "/distribution/channel-multiplier",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN"),
  requireFeature("channel_manager"),
  validate({ body: channelMultiplierBodySchema }),
  updateChannelMultiplier,
);

router.post(
  "/distribution/message-reply",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST"),
  requireFeature("channel_manager"),
  validate({ body: messageReplyBodySchema }),
  sendMessageReply,
);

export default router;
