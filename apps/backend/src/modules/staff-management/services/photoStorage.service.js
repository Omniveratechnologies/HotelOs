import crypto from "node:crypto";

import { ApiError } from "../../../utils/http.js";
import { deleteObject, putObject } from "#/config/r2.js";
import {
  createStaffPhotoUrl,
  keyFromStaffPhotoUrl,
} from "./staffPhotoToken.js";

const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const detectImageType = (buffer) => {
  if (
    buffer.length > 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  )
    return "image/jpeg";
  if (
    buffer.length > 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return "image/png";
  if (
    buffer.length > 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
};

/**
 * Staff photos are private objects. The stored URL is a signed capability
 * served by the backend, never a public R2 URL.
 */
export const uploadStaffPhoto = async ({ buffer, hotelId, staffId }) => {
  const type = detectImageType(buffer);
  if (!type) throw new ApiError(400, "Photo must be a JPG, PNG or WEBP image.");

  const key = `staff/${hotelId}/${staffId}-${crypto.randomBytes(4).toString("hex")}.${EXTENSIONS[type]}`;
  await putObject(key, buffer, { contentType: type, scope: "private" });
  return { key, url: createStaffPhotoUrl(key) };
};

export const deleteStaffPhotoByUrl = async (url) => {
  const key = keyFromStaffPhotoUrl(url);
  if (!key || !key.startsWith("staff/")) return;
  await deleteObject(key, { scope: "private" });
};
