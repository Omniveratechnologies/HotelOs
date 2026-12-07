import express from "express";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import { ROLES } from "#/shared/constants/roles.js";
import { createRateLimiter } from "#/shared/middleware/rateLimiter.middleware.js";
import {
  confirmUploadBodySchema,
  presignUploadBodySchema,
  updateVideoSlotBodySchema,
  videoSlotParamSchema,
} from "../schemas.js";
import * as ctrl from "../controllers/content.controller.js";

const router = express.Router();

// Marketing only needs the resolved sources, never storage keys or credentials.
const publicLimiter = createRateLimiter({
  prefix: "content-videos",
  windowMs: 60 * 1000,
  max: 60,
});
router.get("/videos", publicLimiter, ctrl.getVideos);

router.use(authenticate, authorize(ROLES.SUPER_ADMIN));

// Full admin view; the public GET above only returns normalized sources.
router.get("/videos/settings", ctrl.getVideoSettings);

router.patch(
  "/videos",
  validate({ body: updateVideoSlotBodySchema }),
  ctrl.updateVideo,
);
router.post(
  "/videos/upload-url",
  validate({ body: presignUploadBodySchema }),
  ctrl.createUploadUrl,
);
router.post(
  "/videos/:slot/confirm",
  validate({ params: videoSlotParamSchema, body: confirmUploadBodySchema }),
  ctrl.confirmVideoUpload,
);
router.delete(
  "/videos/:slot/upload",
  validate({ params: videoSlotParamSchema }),
  ctrl.deleteVideoUpload,
);

export default router;
