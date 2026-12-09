import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import express from "express";
import {
  createKitchenOrder,
  getAllOrders,
  getKitchenOrderHistory,
  updateOrderStatus,
  getOrderById,
  deleteOrder,
  updateOrder,
} from "../controllers/order.controller.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  requireActiveSubscription,
  requireFeature,
} from "#/shared/middleware/subscription.middleware.js";
import {
  createKitchenOrderBodySchema,
  kitchenOrderHistoryQuerySchema,
  orderIdParamsSchema,
  updateOrderBodySchema,
  updateOrderStatusBodySchema,
} from "../schemas.js";

const router = express.Router();

router.use(
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST", "KITCHEN"),
  requireActiveSubscription(),
  requireFeature("pos_access"),
);

router.get("/", getAllOrders);
router.get(
  "/history",
  validate({ query: kitchenOrderHistoryQuerySchema }),
  getKitchenOrderHistory,
);
router.post(
  "/",
  validate({ body: createKitchenOrderBodySchema }),
  createKitchenOrder,
);
router.get("/:id", validate({ params: orderIdParamsSchema }), getOrderById);
router.patch(
  "/:id",
  validate({ params: orderIdParamsSchema, body: updateOrderBodySchema }),
  updateOrder,
);
router.patch(
  "/:id/status",
  validate({ params: orderIdParamsSchema, body: updateOrderStatusBodySchema }),
  updateOrderStatus,
);
router.delete("/:id", validate({ params: orderIdParamsSchema }), deleteOrder);

export default router;
