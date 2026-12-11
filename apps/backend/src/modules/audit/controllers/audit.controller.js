import {
  getAuditLogs,
  getAuditStats,
} from "#/shared/services/audit.service.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { requireFeature } from "#/shared/middleware/subscription.middleware.js";
import { z } from "zod";
import { validate } from "#/shared/middleware/validate.middleware.js";
import logger from "#/utils/logger.js";

const auditQuerySchema = z.object({
  event: z.string().optional(),
  actorUserId: z.string().optional(),
  targetUserId: z.string().optional(),
  hotelId: z.string().optional(),
  success: z.enum(["true", "false"]).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  skip: z.string().regex(/^\d+$/).optional(),
});

export const getAuditLogsController = async (req, res, next) => {
  try {
    const filters = {
      event: req.query.event,
      actorUserId: req.query.actorUserId,
      targetUserId: req.query.targetUserId,
      hotelId: req.query.hotelId,
      success:
        req.query.success === "true"
          ? true
          : req.query.success === "false"
            ? false
            : undefined,
      fromDate: req.query.fromDate,
      toDate: req.query.toDate,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      skip: req.query.skip ? Number(req.query.skip) : undefined,
    };

    const logs = await getAuditLogs(filters);
    res.json({ success: true, data: logs, count: logs.length });
  } catch (error) {
    logger.error(error, "Get audit logs error");
    next(error);
  }
};

export const getAuditStatsController = async (req, res, next) => {
  try {
    const filters = {
      hotelId: req.query.hotelId,
      fromDate: req.query.fromDate,
      toDate: req.query.toDate,
    };
    const stats = await getAuditStats(filters);
    res.json({ success: true, data: stats });
  } catch (error) {
    logger.error(error, "Get audit stats error");
    next(error);
  }
};

export const auditLogRoutes = (router) => {
  router.get(
    "/audit-logs",
    authenticate,
    authorize("SUPER_ADMIN"),
    requireFeature("channel_manager"),
    validate({ query: auditQuerySchema }),
    getAuditLogsController,
  );
  router.get(
    "/audit-stats",
    authenticate,
    authorize("SUPER_ADMIN"),
    requireFeature("channel_manager"),
    validate({ query: auditQuerySchema }),
    getAuditStatsController,
  );
};

export default {
  getAuditLogsController,
  getAuditStatsController,
  auditLogRoutes,
};
