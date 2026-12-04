import { z } from "zod";

export const createOutletBodySchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20).optional(),
  type: z
    .enum(["RESTAURANT", "CAFE", "BAR", "ROOM_SERVICE", "KITCHEN"])
    .default("RESTAURANT"),
  description: z.string().trim().max(300).optional().default(""),
  isActive: z.literal(true).default(true),
});

export const updateOutletBodySchema = createOutletBodySchema.partial();

export const outletIdParamsSchema = z.object({
  outletId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid outlet id"),
});
