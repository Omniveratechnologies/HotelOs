import express from "express";
import { getDashboardStats } from "../controllers/dashboard.controller.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { requireActiveSubscription } from "#/shared/middleware/subscription.middleware.js";

const router = express.Router();

router.get(
  "/stats",
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST"),
  requireActiveSubscription(),
  getDashboardStats,
);

export default router;
