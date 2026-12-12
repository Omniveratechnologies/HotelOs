import express from "express";
import { auditLogRoutes } from "../controllers/audit.controller.js";

const router = express.Router();

auditLogRoutes(router);

export default router;
