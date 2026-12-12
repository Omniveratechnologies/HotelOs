import jwt from "jsonwebtoken";
import { env } from "#/config/env.js";

export const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      hotelId: user.hotelId,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    },
  );
};

export const generateKioskToken = (kiosk) => {
  return jwt.sign(
    {
      kioskId: kiosk._id,
      deviceId: kiosk.deviceId,
      hotelId: kiosk.hotelId,
      role: "KIOSK",
    },
    env.jwtSecret,
    {
      expiresIn: "365d",
    },
  );
};

export const generateAccountSelectionToken = ({ email, portal }) => {
  return jwt.sign(
    {
      email,
      portal,
      purpose: "account_selection",
    },
    env.jwtSecret,
    {
      expiresIn: "15m",
    },
  );
};

export const verifyAccountSelectionToken = (token) => {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded || decoded.purpose !== "account_selection") {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};

/**
 * Short-lived proof that step 1 of login (username + password) succeeded.
 * The 2FA verify endpoint must never trust a raw userId from the client.
 */
export const generateTwoFactorChallengeToken = (userId) =>
  jwt.sign({ userId: String(userId), purpose: "2fa_login" }, env.jwtSecret, {
    expiresIn: "5m",
  });

export const verifyTwoFactorChallengeToken = (token, userId) => {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (
      !decoded ||
      decoded.purpose !== "2fa_login" ||
      String(decoded.userId) !== String(userId)
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};
