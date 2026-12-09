import express from "express";
import {
  createOrder,
  verifyPayment,
  getMyOrders,
  getOrderById,
  getHotelOrders,
  createDeskOrder,
  updateHotelOrderStatus,
  createTableOrder,
  verifyTableOrderPayment,
  markPaymentFailed,
  getSessionOrders,
  getPublicOrder,
  getGuestPaymentConfig,
  getTableOrderPaymentConfig,
} from "../controllers/order.controller.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { authenticateSession } from "#/shared/middleware/sessionAuth.middleware.js";
import { createRateLimiter } from "#/shared/middleware/rateLimiter.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  requireActiveSubscription,
  requireFeature,
} from "#/shared/middleware/subscription.middleware.js";
import {
  createOrderBodySchema,
  verifyPaymentBodySchema,
  createTableOrderBodySchema,
  verifyTableOrderPaymentBodySchema,
  markPaymentFailedBodySchema,
  createDeskOrderBodySchema,
  updateHotelOrderStatusBodySchema,
  orderIdParamsSchema,
  getHotelOrdersQuerySchema,
} from "../schemas.js";

const router = express.Router();

const posAccess = [requireActiveSubscription(), requireFeature("pos_access")];

const orderCreateLimiter = createRateLimiter({
  prefix: "order-create",
  windowMs: 60000,
  max: 10,
  message: "Too many orders placed in a short period. Please wait 1 minute.",
  keyGenerator: (req) =>
    (req.session ? req.session._id.toString() : req.ip) || "anonymous",
});

// ---- Staff-facing routes (registered before /:id so they aren't captured) ----
router.get(
  "/staff",
  authenticate,
  authorize("SUB_ADMIN", "RECEPTIONIST"),
  ...posAccess,
  validate({ query: getHotelOrdersQuerySchema }),
  getHotelOrders,
);

router.post(
  "/desk",
  authenticate,
  authorize("SUB_ADMIN", "RECEPTIONIST"),
  ...posAccess,
  validate({ body: createDeskOrderBodySchema }),
  createDeskOrder,
);

router.patch(
  "/:id/status",
  authenticate,
  authorize("SUB_ADMIN", "RECEPTIONIST"),
  ...posAccess,
  validate({
    params: orderIdParamsSchema,
    body: updateHotelOrderStatusBodySchema,
  }),
  updateHotelOrderStatus,
);

// ---- Table-Order (Guest dining table & kiosk sessions) routes ----
router.get("/table-order/payment-config/:hotelId", getTableOrderPaymentConfig);
router.get(
  "/table-order/payment-config",
  authenticateSession({ requireLocation: false }),
  getTableOrderPaymentConfig,
);
router.post(
  "/table-order",
  authenticateSession({ requireLocation: true }),
  ...posAccess,
  orderCreateLimiter,
  validate({ body: createTableOrderBodySchema }),
  createTableOrder,
);
router.get(
  "/table-order",
  authenticateSession({ requireLocation: false }),
  ...posAccess,
  getSessionOrders,
);
router.post(
  "/table-order/verify-payment",
  authenticateSession({ requireLocation: false }),
  ...posAccess,
  validate({ body: verifyTableOrderPaymentBodySchema }),
  verifyTableOrderPayment,
);
router.get(
  "/table-order/:id",
  authenticateSession({ requireLocation: false }),
  ...posAccess,
  validate({ params: orderIdParamsSchema }),
  getPublicOrder,
);
router.post(
  "/table-order/payment-failed",
  authenticateSession({ requireLocation: false }),
  ...posAccess,
  validate({ body: markPaymentFailedBodySchema }),
  markPaymentFailed,
);

// ---- In-room Guest routes ----
router.get(
  "/payment-config",
  authenticate,
  authorize("GUEST"),
  getGuestPaymentConfig,
);
router.post(
  "/",
  authenticate,
  authorize("GUEST"),
  ...posAccess,
  validate({ body: createOrderBodySchema }),
  createOrder,
);
router.post(
  "/verify-payment",
  authenticate,
  authorize("GUEST"),
  ...posAccess,
  validate({ body: verifyPaymentBodySchema }),
  verifyPayment,
);
router.get("/", authenticate, authorize("GUEST"), ...posAccess, getMyOrders);
router.post(
  "/payment-failed",
  authenticate,
  authorize("GUEST"),
  ...posAccess,
  validate({ body: markPaymentFailedBodySchema }),
  markPaymentFailed,
);
router.get(
  "/:id",
  authenticate,
  authorize("GUEST"),
  ...posAccess,
  validate({ params: orderIdParamsSchema }),
  getOrderById,
);
export default router;
