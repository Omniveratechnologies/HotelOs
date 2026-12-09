import crypto from "node:crypto";

import { env } from "#/config/env.js";
import {
  deleteObject,
  generateUploadUrl,
  objectExists,
  publicObjectUrl,
} from "#/config/r2.js";
import MarketingVideoSetting from "../models/MarketingVideoSetting.js";
import { VIDEO_SLOTS } from "../schemas.js";

const MAX_UPLOAD_BYTES = 250 * 1024 * 1024;

function httpError(message, statusCode = 400, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (code) err.code = code;
  return err;
}

/** Normalize supported link sources to a safe embeddable/playable URL. */
export function normalizeVideoLink(rawUrl) {
  let url;
  try {
    url = new URL(String(rawUrl || "").trim());
  } catch {
    throw httpError("Enter a valid https video URL");
  }
  if (url.protocol !== "https:") {
    throw httpError("Only https video URLs are allowed");
  }

  const host = url.hostname.toLowerCase();
  const path = url.pathname.replace(/\/+$/, "");

  // YouTube watch, youtu.be, shorts and embed links all reduce to a video id.
  if (host === "youtu.be" || host === "www.youtu.be") {
    const id = path.slice(1);
    if (/^[\w-]{6,}$/.test(id)) {
      return {
        kind: "youtube",
        src: `https://www.youtube-nocookie.com/embed/${id}`,
      };
    }
  }
  if (
    host === "youtube.com" ||
    host === "www.youtube.com" ||
    host === "m.youtube.com"
  ) {
    const id =
      url.searchParams.get("v") ||
      path.match(/\/(?:shorts|embed|v)\/([\w-]+)/)?.[1];
    if (id && /^[\w-]{6,}$/.test(id)) {
      return {
        kind: "youtube",
        src: `https://www.youtube-nocookie.com/embed/${id}`,
      };
    }
  }
  if (
    host === "vimeo.com" ||
    host === "www.vimeo.com" ||
    host === "player.vimeo.com"
  ) {
    const id = path.match(/\/(?:video\/)?(\d+)/)?.[1];
    if (id)
      return { kind: "vimeo", src: `https://player.vimeo.com/video/${id}` };
  }
  if (/\.(mp4|webm)$/i.test(path)) {
    return { kind: "mp4", src: url.toString() };
  }

  throw httpError(
    "Unsupported video link. Use a YouTube, Vimeo or direct .mp4/.webm URL.",
  );
}

async function getOrCreateSettings() {
  const existing = await MarketingVideoSetting.findOne({ key: "VIDEOS" });
  if (existing) return existing;
  // A single upsert avoids duplicate singleton documents under concurrency.
  return MarketingVideoSetting.findOneAndUpdate(
    { key: "VIDEOS" },
    { $setOnInsert: { key: "VIDEOS" } },
    { upsert: true, new: true },
  );
}

function resolveSlot(slot) {
  if (!slot) return { kind: null, src: null };
  if (slot.mode === "LINK" && slot.linkUrl)
    return normalizeVideoLink(slot.linkUrl);
  if (slot.mode === "UPLOAD" && slot.uploadKey) {
    const src = publicObjectUrl(slot.uploadKey);
    return src ? { kind: "mp4", src } : { kind: null, src: null };
  }
  return { kind: null, src: null };
}

function serialize(settings) {
  const slots = {};
  for (const slotName of VIDEO_SLOTS) {
    const slot = settings[slotName] || {};
    slots[slotName] = {
      mode: slot.mode || "LINK",
      linkUrl: slot.linkUrl || null,
      uploadKey: slot.uploadKey || null,
      fileName: slot.fileName || "",
      contentType: slot.contentType || "",
      size: Number(slot.size || 0),
      uploadedAt: slot.uploadedAt || null,
      resolved: resolveSlot(slot),
    };
  }
  return {
    settings: {
      ...slots,
      publicBaseUrl: env.r2.publicBaseUrl || "",
      updatedAt: settings.updatedAt || null,
    },
  };
}

export async function getMarketingVideos({ forPublic = false } = {}) {
  const settings = await getOrCreateSettings();
  if (forPublic) {
    // Never expose storage keys, file names or link URLs to the public site.
    const videos = {};
    for (const slot of VIDEO_SLOTS) videos[slot] = resolveSlot(settings[slot]);
    return { videos };
  }
  return serialize(settings);
}

export async function updateVideoSlot({ slot, mode, linkUrl }) {
  const settings = await getOrCreateSettings();
  const value = linkUrl || null;
  if (mode === "LINK") {
    // Validate before saving so the public endpoint never emits a bad source.
    normalizeVideoLink(value);
  }
  settings[slot] = {
    ...(settings[slot]?.toObject?.() || settings[slot]),
    mode,
    linkUrl: mode === "LINK" ? value : settings[slot]?.linkUrl || null,
  };
  settings.markModified(slot);
  await settings.save();
  return getMarketingVideos();
}

export async function createUploadTicket({ slot, contentType, size }) {
  if (!size || size > MAX_UPLOAD_BYTES) {
    throw httpError("Video must be smaller than 250 MB");
  }
  const extension = contentType === "video/webm" ? "webm" : "mp4";
  // Keys are generated server-side; clients cannot choose R2 paths.
  const key = `marketing-videos/${slot}/${crypto.randomUUID()}.${extension}`;
  const uploadUrl = await generateUploadUrl(key, {
    contentType,
    scope: "public",
    expiresIn: 15 * 60,
  });
  return { uploadUrl, key, publicUrl: publicObjectUrl(key) };
}

export async function confirmUpload({
  slot,
  key,
  fileName,
  contentType,
  size,
}) {
  if (!key.startsWith(`marketing-videos/${slot}/`)) {
    throw httpError("Upload key does not belong to this slot");
  }
  if (size > MAX_UPLOAD_BYTES)
    throw httpError("Video must be smaller than 250 MB");

  const object = await objectExists(key, { scope: "public" });
  if (!object.exists)
    throw httpError("Uploaded video was not found in storage", 404);
  if (object.size > MAX_UPLOAD_BYTES)
    throw httpError("Uploaded video exceeds 250 MB");

  const settings = await getOrCreateSettings();
  settings[slot] = {
    mode: "UPLOAD",
    linkUrl: settings[slot]?.linkUrl || null,
    uploadKey: key,
    fileName,
    contentType,
    size: object.size || size,
    uploadedAt: new Date(),
  };
  settings.markModified(slot);
  await settings.save();
  return getMarketingVideos();
}

export async function deleteUploadedVideo(slot) {
  const settings = await getOrCreateSettings();
  const key = settings[slot]?.uploadKey;
  if (key) {
    // Only delete keys this feature created.
    if (key.startsWith(`marketing-videos/${slot}/`)) {
      await deleteObject(key, { scope: "public" });
    }
    settings[slot] = {
      mode: "LINK",
      linkUrl: settings[slot]?.linkUrl || null,
      uploadKey: null,
      fileName: "",
      contentType: "",
      size: 0,
      uploadedAt: null,
    };
    settings.markModified(slot);
    await settings.save();
  }
  return getMarketingVideos();
}
