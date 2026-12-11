import express from "express";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { requireFeature } from "#/shared/middleware/subscription.middleware.js";
import {
  getIntelligenceDashboard,
  updateIntelligenceRecommendation,
} from "#/modules/intelligence/controllers/intelligence.controller.js";

const router = express.Router();

router.use(authenticate);
router.use(authorize("SUB_ADMIN"));
router.use(requireFeature("advanced_reports"));

// PMS and cross-property BI dashboards require an active PMS plan. POS-only
// properties must not get PMS Intelligence / Business Intelligence even though
// their plan includes advanced_reports for POS reporting.
router.use(async (req, res, next) => {
  const module = req.params?.module;
  if (module !== "pms" && module !== "bi") return next();
  const { getHotelEntitlements } =
    await import("#/modules/subscriptions/services/entitlement.service.js");
  const entitlements = await getHotelEntitlements(req.user.hotelId);
  if (!entitlements?.pmsPlan) {
    return res.status(403).json({
      success: false,
      code: "PLAN_FEATURE_RESTRICTED",
      message:
        "PMS Intelligence requires a HotelOS PMS plan. Upgrade in Billing.",
    });
  }
  return next();
});

router.post("/bi/recommendations/:id", updateIntelligenceRecommendation);
router.get("/:module/:dashboard", getIntelligenceDashboard);

export default router;
