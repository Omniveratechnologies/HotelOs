import { z } from "zod";

export const createLeadBodySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  phone: z.string().trim().max(20).optional().default(""),
  businessType: z
    .enum(["HOTEL", "RESTAURANT", "BOTH", "OTHER"])
    .default("HOTEL"),
  planCode: z.string().trim().max(60).optional().default(""),
  message: z.string().trim().max(1000).optional().default(""),
  source: z.string().trim().max(40).optional().default("marketing"),
});
