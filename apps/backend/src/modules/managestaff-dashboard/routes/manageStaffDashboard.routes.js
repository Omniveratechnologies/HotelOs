import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { authorize } from "#/shared/middleware/role.middleware.js";
import { Router } from "express";

import { dashboard } from "../controllers/manageStaffDashboard.controller.js";

const manageStaffDashboardRoutes = Router();

manageStaffDashboardRoutes.use(
  authenticate,
  authorize("SUPER_ADMIN", "SUB_ADMIN", "RECEPTIONIST", "KITCHEN"),
);

manageStaffDashboardRoutes.get("/", dashboard);

export default manageStaffDashboardRoutes;
