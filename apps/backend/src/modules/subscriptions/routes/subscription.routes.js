import express from "express";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import { ROLES } from "#/shared/constants/roles.js";
import {
  createOfferBodySchema,
  createPlanBodySchema,
  markPaidBodySchema,
  paymentLinkBodySchema,
  platformGatewayBodySchema,
  checkoutSubscriptionBodySchema,
  updateOfferBodySchema,
  updatePlanBodySchema,
  upsertHotelSubscriptionBodySchema,
  validateOfferBodySchema,
  verifySubscriptionPaymentBodySchema,
} from "../schemas.js";
import * as ctrl from "../controllers/subscription.controller.js";

const router = express.Router();

// Public routes
router.get("/public-plans", ctrl.getPublicPlans);
router.get("/public-status/:hotelId", ctrl.getPublicHotelStatus);

// Sub-Admin self-service routes
router.get(
  "/me",
  authenticate,
  authorize(ROLES.SUB_ADMIN, ROLES.RECEPTIONIST, ROLES.KITCHEN),
  ctrl.getMySubscription,
);
router.post(
  "/me/validate-offer",
  authenticate,
  authorize(ROLES.SUB_ADMIN),
  validate({ body: validateOfferBodySchema }),
  ctrl.validateOffer,
);
router.post(
  "/me/checkout",
  authenticate,
  authorize(ROLES.SUB_ADMIN),
  validate({ body: checkoutSubscriptionBodySchema }),
  ctrl.createSubscriptionCheckout,
);
router.post(
  "/me/verify",
  authenticate,
  authorize(ROLES.SUB_ADMIN),
  validate({ body: verifySubscriptionPaymentBodySchema }),
  ctrl.verifySubscriptionPayment,
);
router.get(
  "/me/invoices",
  authenticate,
  authorize(ROLES.SUB_ADMIN),
  ctrl.getMyInvoices,
);
router.get(
  "/me/invoices/:invoiceId/pdf",
  authenticate,
  authorize(ROLES.SUB_ADMIN, ROLES.SUPER_ADMIN),
  ctrl.downloadInvoicePdf,
);
router.delete(
  "/me/queued-downgrade",
  authenticate,
  authorize(ROLES.SUB_ADMIN),
  ctrl.cancelQueuedDowngrade,
);

// Super-Admin management routes
router.use(authenticate, authorize(ROLES.SUPER_ADMIN));

router.get("/gateway-settings", ctrl.getPlatformGatewaySettings);
router.patch(
  "/gateway-settings",
  validate({ body: platformGatewayBodySchema }),
  ctrl.updatePlatformGatewaySettings,
);
router.post("/gateway-test", ctrl.testPlatformGateway);
router.get("/feature-catalog", ctrl.getFeatureCatalog);
router.get("/plans", ctrl.listAllPlans);
router.post(
  "/plans",
  validate({ body: createPlanBodySchema }),
  ctrl.createPlan,
);
router.patch(
  "/plans/:planId",
  validate({ body: updatePlanBodySchema }),
  ctrl.updatePlan,
);
router.delete("/plans/:planId", ctrl.deletePlan);

router.get("/offers", ctrl.listOffers);
router.post(
  "/offers",
  validate({ body: createOfferBodySchema }),
  ctrl.createOffer,
);
router.patch(
  "/offers/:offerId",
  validate({ body: updateOfferBodySchema }),
  ctrl.updateOffer,
);
router.delete("/offers/:offerId", ctrl.deleteOffer);

router.get("/hotels", ctrl.listHotelSubscriptions);
router.put(
  "/hotels/:hotelId",
  validate({ body: upsertHotelSubscriptionBodySchema }),
  ctrl.upsertHotelSubscription,
);

router.delete("/hotels/:hotelId/queued-downgrade", ctrl.cancelQueuedDowngrade);
router.get("/hotels/:hotelId/invoices", ctrl.listHotelInvoices);
router.post(
  "/hotels/:hotelId/payment-link",
  validate({ body: paymentLinkBodySchema }),
  ctrl.createHotelPaymentLink,
);
router.patch(
  "/hotels/:hotelId/mark-paid",
  validate({ body: markPaidBodySchema }),
  ctrl.markHotelSubscriptionPaid,
);

router.get("/invoices", ctrl.listAllInvoices);

export default router;
