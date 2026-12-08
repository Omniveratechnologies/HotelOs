import express from "express";
import {
  categoryCrud,
  modifierGroupCrud,
  discountCrud,
  pricingRuleCrud,
} from "../controllers/menu.controller.js";
import Discount from "../models/Discount.js";
import { discountDTO } from "../dto/discount.dto.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import {
  requireActiveSubscription,
  requireFeature,
} from "#/shared/middleware/subscription.middleware.js";

const router = express.Router();

const getPublicDiscounts = async (req, res) => {
  try {
    const discounts = await Discount.find({
      hotelId: req.params.hotelId,
      status: true,
    });
    return res
      .status(200)
      .json({ success: true, data: discounts.map(discountDTO) });
  } catch {
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch offers" });
  }
};

// PUBLIC — accessed by guest table-order app without staff credentials
// oxlint-disable-next-line oxc/no-async-endpoint-handlers -- Express 5 forwards async errors
router.get("/discounts/public/:hotelId", getPublicDiscounts);

// Staff-managed routes — require an active subscription. Menu management is
// gated on pos_access so hotels without a POS plan cannot create/edit menu
// data; they see a lock/upgrade prompt in the UI instead.
router.use(
  authenticate,
  authorize("SUB_ADMIN", "KITCHEN", "RECEPTIONIST"),
  requireActiveSubscription(),
);

router.get("/categories", categoryCrud.list);
router.post("/categories", requireFeature("pos_access"), categoryCrud.create);
router.patch("/categories/:id", categoryCrud.update);
router.delete("/categories/:id", categoryCrud.remove);

router.get("/modifier-groups", modifierGroupCrud.list);
router.post(
  "/modifier-groups",
  requireFeature("pos_access"),
  modifierGroupCrud.create,
);
router.patch("/modifier-groups/:id", modifierGroupCrud.update);
router.delete("/modifier-groups/:id", modifierGroupCrud.remove);

router.get("/discounts", discountCrud.list);
router.post("/discounts", requireFeature("pos_access"), discountCrud.create);
router.patch("/discounts/:id", discountCrud.update);
router.delete("/discounts/:id", discountCrud.remove);

router.get("/pricing-rules", pricingRuleCrud.list);
router.post(
  "/pricing-rules",
  requireFeature("pos_access"),
  pricingRuleCrud.create,
);
router.patch("/pricing-rules/:id", pricingRuleCrud.update);
router.delete("/pricing-rules/:id", pricingRuleCrud.remove);

export default router;
