import express from "express";
import {
  createServiceRequest,
  getMyServiceRequests,
  getHotelRequests,
  getAdminRequests,
  createDeskRequest,
  updateHotelRequestStatus,
  updateAdminRequestStatus,
  createTableOrderServiceRequest,
} from "../controllers/serviceRequest.controller.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { authenticateSession } from "#/shared/middleware/sessionAuth.middleware.js";
import { requireActiveSubscription } from "#/shared/middleware/subscription.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  createServiceRequestBodySchema,
  createTableOrderServiceRequestBodySchema,
  createDeskRequestBodySchema,
  updateRequestStatusBodySchema,
  requestIdParamsSchema,
  getHotelRequestsQuerySchema,
} from "../schemas.js";

const router = express.Router();

// ---- Table / Kiosk guest assistance route ----
router.post(
  "/table-order",
  authenticateSession({ requireLocation: true }),
  validate({ body: createTableOrderServiceRequestBodySchema }),
  createTableOrderServiceRequest,
);

// ---- Super-Admin platform routes ----
router.get(
  "/admin",
  authenticate,
  authorize("SUPER_ADMIN"),
  validate({ query: getHotelRequestsQuerySchema }),
  getAdminRequests,
);

router.patch(
  "/admin/:id/status",
  authenticate,
  authorize("SUPER_ADMIN"),
  validate({
    params: requestIdParamsSchema,
    body: updateRequestStatusBodySchema,
  }),
  updateAdminRequestStatus,
);

// ---- Staff-facing routes (registered before /:id so they aren't captured) ----
router.get(
  "/staff",
  authenticate,
  authorize("SUB_ADMIN", "RECEPTIONIST"),
  requireActiveSubscription(),
  validate({ query: getHotelRequestsQuerySchema }),
  getHotelRequests,
);

router.post(
  "/desk",
  authenticate,
  authorize("SUB_ADMIN", "RECEPTIONIST"),
  requireActiveSubscription(),
  validate({ body: createDeskRequestBodySchema }),
  createDeskRequest,
);

router.patch(
  "/:id/status",
  authenticate,
  authorize("SUB_ADMIN", "RECEPTIONIST"),
  requireActiveSubscription(),
  validate({
    params: requestIdParamsSchema,
    body: updateRequestStatusBodySchema,
  }),
  updateHotelRequestStatus,
);

// ---- Guest-facing routes ----
router.post(
  "/",
  authenticate,
  authorize("GUEST"),
  requireActiveSubscription(),
  validate({ body: createServiceRequestBodySchema }),
  createServiceRequest,
);
router.get(
  "/",
  authenticate,
  authorize("GUEST"),
  requireActiveSubscription(),
  getMyServiceRequests,
);

export default router;
