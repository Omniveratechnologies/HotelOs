import express from "express";
import { createLead } from "../controllers/lead.controller.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import { createRateLimiter } from "#/shared/middleware/rateLimiter.middleware.js";
import { createLeadBodySchema } from "../schemas.js";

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

export default router;
