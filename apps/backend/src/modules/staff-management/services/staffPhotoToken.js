import crypto from "node:crypto";

import { env } from "#/config/env.js";

const PHOTO_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Staff photo URLs are capabilities: they identify a private R2 object and
 * carry a signed expiry. The public endpoint exchanges them for a short-lived
 * presigned R2 URL, so the bucket itself never needs public access.
 */
function sign(payload) {
  return crypto
    .createHmac("sha256", env.jwtSecret)
    .update(payload)
    .digest("base64url");
}

function parse(token, { checkExpiry = true } = {}) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.key || typeof data.key !== "string") return null;
    if (checkExpiry && (!data.exp || data.exp < Date.now())) return null;
    return data.key;
  } catch {
    return null;
  }
}

export function createStaffPhotoUrl(key) {
  const payload = Buffer.from(
    JSON.stringify({ key, exp: Date.now() + PHOTO_TTL_MS }),
  ).toString("base64url");
  return `${env.publicApiUrl}/api/v1/staffManagement/photo/${payload}.${sign(payload)}`;
}

export function verifyStaffPhotoToken(token) {
  return parse(token);
}

// Deleting an old photo must work even after its capability URL has expired.
export function keyFromStaffPhotoUrl(url) {
  const token = String(url || "").split("/photo/")[1];
  return token ? parse(token, { checkExpiry: false }) : null;
}
