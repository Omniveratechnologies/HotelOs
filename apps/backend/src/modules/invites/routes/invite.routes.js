import express from "express";

import {
  sendInvite,
  verifyInvite,
  acceptInvite,
  listInvites,
  cancelInvite,
} from "../controllers/invite.controller.js";

import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { checkResourceLimit } from "#/shared/middleware/subscription.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  sendInviteBodySchema,
  verifyInviteBodySchema,
  acceptInviteBodySchema,
} from "../schemas.js";

const router = express.Router();

// =====================================================
// VERIFY INVITATION
// PUBLIC
// =====================================================

router.post(
  "/verify",
  validate({ body: verifyInviteBodySchema }),
  verifyInvite,
);

// =====================================================
// ACCEPT INVITATION + CREATE ACCOUNT
// PUBLIC
// =====================================================

router.post(
  "/accept",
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
  checkResourceLimit("users"),
  validate({ body: sendInviteBodySchema }),
  sendInvite,
);

router.delete(
  "/:inviteId",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN"),
  cancelInvite,
);

export default router;
