import { z } from "zod";

// Common date validation
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format");

// Query schemas
export const getLiveRatesQuerySchema = z.object({
  hotelId: z.string().optional(),
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
});

export const getLiveInventoryQuerySchema = z.object({
  hotelId: z.string().optional(),
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
});

// Message reply schema (Aiosell Message Reply API).
export const messageReplyBodySchema = z.object({
  hotelId: z.string().optional(),
  channel: z.string().min(1, "channel is required"),
  content: z.string().min(1, "content is required"),
  conversationId: z.string().min(1, "conversationId is required"),
  roomCode: z.string().optional(),
  bookingId: z.string().optional(),
});

// Rate update schemas
const rateUpdateSchema = z.object({
  roomCode: z.string().min(1, "roomCode is required"),
  rate: z.number().nonnegative("rate must be non-negative"),
  rateplanCode: z.string().min(1, "rateplanCode is required"),
});

const rateUpdateBlockSchema = z.object({
  startDate: dateSchema,
  endDate: dateSchema,
  rates: z.array(rateUpdateSchema).min(1, "At least one rate is required"),
});

export const updateRatesBodySchema = z.object({
  updates: z
    .array(rateUpdateBlockSchema)
    .min(1, "At least one update block is required"),
  hotelId: z.string().optional(),
});

const restrictionValuesSchema = {
  stopSell: z.boolean().nullable().optional(),
  minimumStay: z.number().int().nonnegative().nullable().optional(),
  maximumStay: z.number().int().nonnegative().nullable().optional(),
  closeOnArrival: z.boolean().nullable().optional(),
  closeOnDeparture: z.boolean().nullable().optional(),
  minimumStayArrival: z.number().int().nonnegative().nullable().optional(),
  maximumStayArrival: z.number().int().nonnegative().nullable().optional(),
  exactStayArrival: z.number().int().nonnegative().nullable().optional(),
  minimumAdvanceReservation: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional(),
  maximumAdvanceReservation: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional(),
};

const commonRestrictionFields = {
  ...restrictionValuesSchema,
  restrictions: z.object(restrictionValuesSchema).optional(),
  restriction: z.string().optional(),
};

export const updateRateRestrictionsBodySchema = z.object({
  toChannels: z.array(z.string().min(1)).optional(),
  updates: z
    .array(
      z.object({
        startDate: dateSchema,
        endDate: dateSchema,
        rates: z
          .array(
            z.object({
              roomCode: z.string().min(1),
              rateplanCode: z.string().min(1).optional(),
              ...commonRestrictionFields,
            }),
          )
          .min(1),
      }),
    )
    .min(1),
  hotelId: z.string().optional(),
});

// Inventory update schemas
const inventoryUpdateSchema = z.object({
  roomCode: z.string().min(1, "roomCode is required"),
  available: z
    .number()
    .int()
    .nonnegative("available must be a non-negative integer"),
});

const inventoryUpdateBlockSchema = z.object({
  startDate: dateSchema,
  endDate: dateSchema,
  rooms: z.array(inventoryUpdateSchema).min(1, "At least one room is required"),
});

export const updateInventoryBodySchema = z.object({
  updates: z
    .array(inventoryUpdateBlockSchema)
    .min(1, "At least one update block is required"),
  hotelId: z.string().optional(),
});

export const updateInventoryRestrictionsBodySchema = z.object({
  toChannels: z.array(z.string().min(1)).optional(),
  updates: z
    .array(
      z.object({
        startDate: dateSchema,
        endDate: dateSchema,
        toChannels: z.array(z.string()).optional(),
        rooms: z
          .array(
            z.object({
              roomCode: z.string().min(1),
              ...commonRestrictionFields,
            }),
          )
          .min(1),
      }),
    )
    .min(1),
  hotelId: z.string().optional(),
});

// Mark no-show schema
export const markNoShowBodySchema = z.object({
  bookingId: z.string().min(1, "bookingId is required"),
  channel: z.enum(["booking.com", "gommt"]),
  hotelId: z.string().optional(),
});

// Channel multiplier schema
export const channelMultiplierBodySchema = z.object({
  multiplier: z.number().positive("multiplier must be positive"),
  channels: z
    .array(z.string().min(1))
    .min(1, "At least one channel is required"),
  hotelId: z.string().optional(),
});
