import crypto from "node:crypto";
import ChannelManagerConfig from "#/modules/channel-manager/config/models/ChannelManagerConfig.js";
import { env } from "#/config/env.js";

import logger from "#/utils/logger.js";

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

// Validates the incoming Basic Auth header against the stored
// ChannelManagerConfig credentials (or env.aiosell fallback).
export const validateBasicAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Basic ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const config = await ChannelManagerConfig.findOne().select("+password");

    // Inbound webhook credentials must come from ONE source only. Never mix
    // a DB username with an env password, and never reuse the outbound
    // Aiosell partner credentials as the inbound webhook secret.
    const envUsername = env.aiosell?.webhookUsername;
    const envPassword = env.aiosell?.webhookPassword;
    const dbConfigured = Boolean(config?.username && config?.password);
    const envConfigured = Boolean(envUsername && envPassword);

    if (!dbConfigured && !envConfigured) {
      return res.status(401).json({
        success: false,
        message: "Channel manager not configured",
      });
    }

    const username = envConfigured ? envUsername : config.username;
    const password = envConfigured ? envPassword : config.password;

    const expectedAuth =
      "Basic " + Buffer.from(`${username}:${password}`).toString("base64");

    if (!timingSafeEqualStr(authHeader, expectedAuth)) {
      logger.warn("Invalid Basic Auth on channel manager webhook");
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    next();
  } catch (error) {
    logger.error(error, "Basic auth validation error");
    return res.status(500).json({
      success: false,
      message: "Authentication error",
    });
  }
};
