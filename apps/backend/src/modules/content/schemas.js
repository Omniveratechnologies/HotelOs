import { z } from "zod";

export const VIDEO_SLOTS = ["home", "pms", "pos", "fallback"];

export const videoSlotParamSchema = z.object({
  slot: z.enum(VIDEO_SLOTS),
});

export const updateVideoSlotBodySchema = z
  .object({
    slot: z.enum(VIDEO_SLOTS),
    mode: z.enum(["LINK", "UPLOAD"]),
    linkUrl: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((body) => body.mode !== "LINK" || Boolean(body.linkUrl), {
    path: ["linkUrl"],
    message: "A video URL is required in Link mode",
  });

export const presignUploadBodySchema = z.object({
  slot: z.enum(VIDEO_SLOTS),
  fileName: z.string().trim().min(1).max(200),
  contentType: z.enum(["video/mp4", "video/webm"]),
  size: z
    .number()
    .int()
    .positive()
    .max(250 * 1024 * 1024),
});

export const confirmUploadBodySchema = z.object({
  key: z.string().trim().min(1).max(300),
  fileName: z.string().trim().min(1).max(200),
  contentType: z.enum(["video/mp4", "video/webm"]),
  size: z
    .number()
    .int()
    .positive()
    .max(250 * 1024 * 1024),
});
