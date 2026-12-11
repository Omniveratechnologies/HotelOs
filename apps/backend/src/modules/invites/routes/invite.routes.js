import express from "express";
import rateLimit from "express-rate-limit";

import {
  sendInvite,
  verifyInvite,
  acceptInvite,
  listInvites,
  cancelInvite,
  resendInvite,
} from "../controllers/invite.controller.js";

import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import {
  checkResourceLimit,
  requireRoleFeature,
} from "#/shared/middleware/subscription.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  sendInviteBodySchema,
  verifyInviteBodySchema,
  acceptInviteBodySchema,
} from "../schemas.js";

const router = express.Router();

// Public invite endpoints accept a bearer token directly — throttle them.
const publicInviteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many invitation attempts, try again later",
  },
  skip: (req) =>
    process.env.NODE_ENV === "test" &&
    req.headers["x-test-rate-limit"] !== "true",
});

// =====================================================
// VERIFY INVITATION
// PUBLIC
// =====================================================

router.post(
  "/verify",
  publicInviteLimiter,
  validate({ body: verifyInviteBodySchema }),
  verifyInvite,
);

// =====================================================
// ACCEPT INVITATION + CREATE ACCOUNT
// PUBLIC
// =====================================================

router.post(
  "/accept",
  publicInviteLimiter,
  validate({ body: acceptInviteBodySchema }),
  acceptInvite,
);

// =====================================================
// SEND INVITATION
// AUTHENTICATED
// =====================================================

router.get(
  "/",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN"),
  listInvites,
);

router.post(
  "/",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN"),
  checkResourceLimit("users"),
  validate({ body: sendInviteBodySchema }),
  requireRoleFeature("receptionist_access", "RECEPTIONIST"),
  sendInvite,
);

router.post(
  "/resend",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN"),
  resendInvite,
);

router.post(
  "/:inviteId/resend",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN"),
  resendInvite,
);

router.delete(
  "/:inviteId",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN"),
  cancelInvite,
);

export default router;
