import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  login,
  logout,
  forgotUsername,
  forgotPassword,
  resetPassword,
  changePassword,
  getResetPasswordAccounts,
  selectResetPasswordAccount,
  listAccessibleHotels,
  switchHotel,
  getMe,
  updateProfile,
} from "../controllers/auth.controller.js";
import { authenticate } from "#/shared/middleware/auth.middleware.js";
import { validate } from "#/shared/middleware/validate.middleware.js";
import {
  loginBodySchema,
  forgotUsernameBodySchema,
  forgotPasswordBodySchema,
  resetPasswordBodySchema,
  changePasswordBodySchema,
  getResetAccountsQuerySchema,
  selectResetAccountBodySchema,
  switchHotelBodySchema,
  updateProfileBodySchema,
} from "../schemas.js";

const router = express.Router();

// Rate limiter for auth endpoints (10 requests per 15 minutes)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { success: false, message: "Too many attempts, try again later" },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    process.env.NODE_ENV === "test" &&
    req.headers["x-test-rate-limit"] !== "true",
});

// Stricter rate limiter for failed login attempts (5 failed requests per 15 minutes per IP+username)
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) =>
    `${req.ip}:${String(req.body?.username || "")
      .trim()
      .toLowerCase()}`,
  message: {
    success: false,
    message: "Too many login attempts, try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    process.env.NODE_ENV === "test" &&
    req.headers["x-test-rate-limit"] !== "true",
});

router.post("/login", loginLimiter, validate({ body: loginBodySchema }), login);

router.post("/logout", authenticate, logout);

// Multi-property owners: list and switch the active property scope.
router.get("/hotels", authenticate, listAccessibleHotels);
router.post(
  "/switch-hotel",
  authenticate,
  validate({ body: switchHotelBodySchema }),
  switchHotel,
);

// Password / username recovery
router.post(
  "/forgot-username",
  authLimiter,
  validate({ body: forgotUsernameBodySchema }),
  forgotUsername,
);

router.post(
  "/forgot-password",
  authLimiter,
  validate({ body: forgotPasswordBodySchema }),
  forgotPassword,
);

router.post(
  "/reset-password",
  authLimiter,
  validate({ body: resetPasswordBodySchema }),
  resetPassword,
);

router.get(
  "/reset-password/accounts",
  authLimiter,
  validate({ query: getResetAccountsQuerySchema }),
  getResetPasswordAccounts,
);

router.post(
  "/reset-password/select-account",
  authLimiter,
  validate({ body: selectResetAccountBodySchema }),
  selectResetPasswordAccount,
);

router.get("/me", authenticate, getMe);
router.patch(
  "/profile",
  authenticate,
  validate({ body: updateProfileBodySchema }),
  updateProfile,
);

// Change password (authenticated)
router.post(
  "/change-password",
  authenticate,
  validate({ body: changePasswordBodySchema }),
  changePassword,
);

export default router;
