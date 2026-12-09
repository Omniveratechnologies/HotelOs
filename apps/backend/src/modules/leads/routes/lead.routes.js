import express from "express";
import {
  createLead,
  listLeads,
  updateLead,
} from "../controllers/lead.controller.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { ROLES } from "#/shared/constants/roles.js";
import { createRateLimiter } from "#/shared/middleware/rateLimiter.middleware.js";
import {
  createLeadBodySchema,
  listLeadsQuerySchema,
  updateLeadBodySchema,
} from "../schemas.js";

const router = express.Router();

const leadLimiter = createRateLimiter({
  prefix: "marketing-lead",
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: "Too many requests. Please try again later.",
});

router.post(
  "/",
  leadLimiter,
  validate({ body: createLeadBodySchema }),
  createLead,
);

// Everything below is Super-Admin only.
router.use(authenticate, authorize(ROLES.SUPER_ADMIN));

router.get("/", validate({ query: listLeadsQuerySchema }), listLeads);
router.patch("/:leadId", validate({ body: updateLeadBodySchema }), updateLead);

export default router;
