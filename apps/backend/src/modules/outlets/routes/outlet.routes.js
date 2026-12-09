import express from "express";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  checkResourceLimit,
  requireActiveSubscription,
  requireFeature,
} from "#/shared/middleware/subscription.middleware.js";
import { ROLES } from "#/shared/constants/roles.js";
import {
  createOutletBodySchema,
  updateOutletBodySchema,
  outletIdParamsSchema,
} from "../schemas.js";
import * as ctrl from "../controllers/outlet.controller.js";

const router = express.Router();

router.use(
  authenticate,
  authorize(ROLES.SUB_ADMIN, ROLES.RECEPTIONIST, ROLES.KITCHEN),
  requireActiveSubscription(),
);

router.get("/", ctrl.listOutlets);
router.get(
  "/:outletId",
  validate({ params: outletIdParamsSchema }),
  ctrl.getOutlet,
);
router.post(
  "/",
  authorize(ROLES.SUB_ADMIN),
  requireFeature("pos_access"),
  checkResourceLimit("outlets"),
  validate({ body: createOutletBodySchema }),
  ctrl.createOutlet,
);
router.patch(
  "/:outletId",
  authorize(ROLES.SUB_ADMIN),
  validate({ params: outletIdParamsSchema, body: updateOutletBodySchema }),
  ctrl.updateOutlet,
);
router.delete(
  "/:outletId",
  authorize(ROLES.SUB_ADMIN),
  validate({ params: outletIdParamsSchema }),
  ctrl.deleteOutlet,
);

export default router;
