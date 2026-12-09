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
  checkoutToken: z.string().trim().max(80).optional().default(""),
  purpose: z
    .enum(["BUY_HOTELOS", "NEXUS_QUOTE", "DEMO", "SUPPORT", "NEWSLETTER"])
    .default("DEMO"),
  rooms: z.number().int().min(0).max(10000).optional().default(0),
  outlets: z.number().int().min(0).max(1000).optional().default(0),
  devices: z.number().int().min(0).max(1000).optional().default(0),
  preferredContact: z
    .enum(["EMAIL", "PHONE", "WHATSAPP"])
    .optional()
    .default("EMAIL"),
  preferredTimeSlot: z
    .enum(["MORNING", "AFTERNOON", "EVENING"])
    .optional()
    .nullable(),
  consent: z.boolean().optional().default(false),
});

export const listLeadsQuerySchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CONVERTED", "CLOSED"]).optional(),
  source: z.string().trim().max(40).optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateLeadBodySchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CONVERTED", "CLOSED"]).optional(),
  notes: z.string().trim().max(2000).optional(),
});
