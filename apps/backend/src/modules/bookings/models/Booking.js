import mongoose from "mongoose";

import {
  RESERVATION_STATUSES,
  RESERVATION_SOURCES,
  OTA_CHANNELS,
  PAYMENT_STATUSES,
} from "../constants.js";
import { encrypt, decrypt } from "#/shared/services/encryption.service.js";
import { GUEST_ID_TYPES } from "#/shared/constants/guest.js";

const addOnSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    quantity: { type: Number, default: 1, min: 1 },
  },
  { _id: false },
);

const pricingSnapshotSchema = new mongoose.Schema(
  {
    // Snapshot taken at booking time — later rate changes must not alter it.
    nightlyRate: { type: Number, default: 0, min: 0 },
    rateSource: {
      type: String,
      enum: ["ratePlan", "room", "override"],
      default: "room",
    },
    roomCharge: { type: Number, default: 0 },
    addOns: { type: [addOnSchema], default: [] },
    addOnsTotal: { type: Number, default: 0 },
    discount: {
      type: { type: String, enum: ["percent", "flat"], default: null },
      value: { type: Number, default: 0 },
      amount: { type: Number, default: 0 },
    },
    taxableBase: { type: Number, default: 0 },
    taxPercent: { type: Number, default: 12 },
    taxAmount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    itemizedLines: {
      type: [
        new mongoose.Schema(
          {
            roomTypeCode: { type: String, trim: true, lowercase: true },
            rooms: { type: Number, default: 1 },
            nights: { type: Number, default: 1 },
            nightlyRate: { type: Number, default: 0 },
            subtotal: { type: Number, default: 0 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    currency: { type: String, default: "INR", trim: true },
  },
  { _id: false },
);

const otaInfoSchema = new mongoose.Schema(
  {
    channel: { type: String, enum: OTA_CHANNELS, default: null },
    otaBookingId: { type: String, trim: true, default: null },
    confirmationCode: { type: String, trim: true, default: null },
    otaRatePlanName: { type: String, trim: true, default: null },
    otaRoomName: { type: String, trim: true, default: null },
    commissionPercent: { type: Number, default: 0 },
    commissionAmount: { type: Number, default: 0 },
    netAmount: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ["prepaid-by-ota", "pay-at-hotel"],
      default: null,
    },
    cancellationPolicy: {
      freeUntil: { type: Date, default: null },
      penalty: { type: String, default: null },
    },
  },
  { _id: false },
);

const auditEntrySchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true, trim: true },
    from: { type: String, default: null },
    to: { type: String, default: null },
    note: { type: String, default: null, trim: true },
  },
  { _id: false },
);

const roomAllocationSchema = new mongoose.Schema(
  {
    allocationId: { type: String, trim: true, default: null },
    roomTypeCode: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      default: null,
    },
    roomNumber: {
      type: String,
      trim: true,
      default: null,
    },
    ratePlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RatePlan",
      default: null,
    },
    nightlyRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    adults: {
      type: Number,
      default: 1,
      min: 1,
    },
    children: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Encrypted sensitive occupant fields
    occupantNameEncrypted: {
      type: String,
      trim: true,
      default: null,
    },
    occupantPhoneEncrypted: {
      type: String,
      trim: true,
      default: null,
    },
    occupantEmailEncrypted: {
      type: String,
      trim: true,
      default: null,
    },
    occupantIdTypeEncrypted: {
      type: String,
      trim: true,
      default: null,
    },
    occupantIdNumberEncrypted: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: [
        "unassigned",
        "assigned",
        "checked-in",
        "checked-out",
        "cancelled",
      ],
      default: "unassigned",
    },
    notes: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { _id: true },
);

// Virtual getters/setters for encrypted fields
roomAllocationSchema
  .virtual("occupantName")
  .get(function () {
    if (!this.occupantNameEncrypted) return null;
    try {
      return decrypt(this.occupantNameEncrypted);
    } catch {
      return this.occupantNameEncrypted;
    }
  })
  .set(function (value) {
    this.occupantNameEncrypted = value ? encrypt(String(value)) : null;
  });

roomAllocationSchema
  .virtual("occupantPhone")
  .get(function () {
    if (!this.occupantPhoneEncrypted) return null;
    try {
      return decrypt(this.occupantPhoneEncrypted);
    } catch {
      return this.occupantPhoneEncrypted;
    }
  })
  .set(function (value) {
    this.occupantPhoneEncrypted = value ? encrypt(String(value)) : null;
  });

roomAllocationSchema
  .virtual("occupantEmail")
  .get(function () {
    if (!this.occupantEmailEncrypted) return null;
    try {
      return decrypt(this.occupantEmailEncrypted);
    } catch {
      return this.occupantEmailEncrypted;
    }
  })
  .set(function (value) {
    this.occupantEmailEncrypted = value ? encrypt(String(value)) : null;
  });

roomAllocationSchema
  .virtual("occupantIdType")
  .get(function () {
    if (!this.occupantIdTypeEncrypted) return null;
    try {
      return decrypt(this.occupantIdTypeEncrypted);
    } catch {
      return this.occupantIdTypeEncrypted;
    }
  })
  .set(function (value) {
    this.occupantIdTypeEncrypted = value ? encrypt(String(value)) : null;
  });

roomAllocationSchema
  .virtual("occupantIdNumber")
  .get(function () {
    if (!this.occupantIdNumberEncrypted) return null;
    try {
      return decrypt(this.occupantIdNumberEncrypted);
    } catch {
      return this.occupantIdNumberEncrypted;
    }
  })
  .set(function (value) {
    this.occupantIdNumberEncrypted = value ? encrypt(String(value)) : null;
  });

// Ensure virtuals are included in JSON
roomAllocationSchema.set("toJSON", { virtuals: true });
roomAllocationSchema.set("toObject", { virtuals: true });

const roomRequirementSchema = new mongoose.Schema(
  {
    roomTypeCode: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    rooms: {
      type: Number,
      required: true,
      min: 1,
    },
    adultsPerRoom: {
      type: Number,
      default: 1,
      min: 1,
    },
    childrenPerRoom: {
      type: Number,
      default: 0,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { _id: false },
);

const groupInfoSchema = new mongoose.Schema(
  {
    groupName: { type: String, trim: true, default: null },
    groupType: { type: String, trim: true, default: null },
    companyName: { type: String, trim: true, default: null },
    organizerName: { type: String, trim: true, default: null },
    organizerPhone: { type: String, trim: true, default: null },
    organizerEmail: { type: String, trim: true, default: null },
    billingMode: {
      type: String,
      enum: ["Master Folio", "Individual Folio", "Split"],
      default: "Master Folio",
    },
  },
  { _id: false },
);

const guestRosterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: null },
    email: { type: String, trim: true, default: null },
    designation: { type: String, trim: true, default: null },
    assignedRoom: { type: String, trim: true, default: null },
    roomTypeCode: { type: String, trim: true, default: null },
    notes: { type: String, trim: true, default: null },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false },
);

const bookingDocumentSchema = new mongoose.Schema(
  {
    idType: { type: String, required: true, trim: true, enum: GUEST_ID_TYPES },
    idNumber: { type: String, required: true, trim: true },
    frontImage: { type: String, required: true, trim: true },
    backImage: { type: String, default: null, trim: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const bookingSchema = new mongoose.Schema(
  {
    reservationNo: {
      type: String,
      trim: true,
      default: null,
    },

    source: {
      type: String,
      enum: RESERVATION_SOURCES,
      default: "DIRECT",
    },

    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      // Optional — OTA bookings may arrive without any guest data (OTAs do
      // not always share it). Only direct-stay bookings always have a user.
      default: null,
    },

    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },

    // Assigned physical room; stays null until auto-assign / manual assign.
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      default: null,
    },

    // Requested room type (Aiosell roomCode) — set for every new booking.
    roomTypeCode: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },

    ratePlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RatePlan",
      default: null,
    },

    mealPlan: {
      type: String,
      enum: ["EP", "AP", "MAP", "CP", "BP", null],
      default: null,
    },

    checkIn: {
      type: Date,
    },

    checkOut: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: "confirmed",
    },

    rooms: { type: Number, default: 1, min: 1 },
    adults: { type: Number, default: 1, min: 0 },
    children: { type: Number, default: 0, min: 0 },
    infants: { type: Number, default: 0, min: 0 },

    roomAllocations: {
      type: [roomAllocationSchema],
      default: [],
    },

    roomRequirements: {
      type: [roomRequirementSchema],
      default: [],
    },

    groupInfo: {
      type: groupInfoSchema,
      default: null,
    },

    guestRoster: {
      type: [guestRosterSchema],
      default: [],
    },

    guestType: {
      type: String,
      trim: true,
      default: "individual",
    },

    purpose: {
      type: String,
      default: null,
      trim: true,
    },

    specialRequests: {
      type: String,
      default: null,
      trim: true,
    },

    dndEnabled: {
      type: Boolean,
      default: false,
    },

    pricing: {
      type: pricingSnapshotSchema,
      default: () => ({}),
    },

    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "unpaid",
    },

    // Set when the receptionist approves the guest's digital check-in.
    checkInVerified: {
      type: Boolean,
      default: false,
    },

    documents: {
      type: [bookingDocumentSchema],
      default: [],
    },

    signatureImage: {
      type: String,
      default: null,
    },

    otaInfo: {
      type: otaInfoSchema,
      default: null,
    },

    cancellation: {
      type: new mongoose.Schema(
        {
          reason: { type: String, trim: true, default: null },
          at: { type: Date, default: null },
          by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
          },
          charge: { type: Number, default: 0 },
        },
        { _id: false },
      ),
      default: null,
    },

    auditTrail: {
      type: [auditEntrySchema],
      default: [],
    },

    // ---- Channel manager / OTA legacy metadata (kept for Aiosell flows) ----

    // Booking source label — "DIRECT" for direct stays, OTA name otherwise.
    channel: {
      type: String,
      default: "DIRECT",
      trim: true,
    },

    // Aiosell's booking identifier, used to match modify/cancel webhooks.
    aiosellBookingId: {
      type: String,
      default: null,
      trim: true,
    },

    // When the OTA created the booking.
    bookedOn: {
      type: Date,
      default: null,
    },

    totalAmountBeforeTax: {
      type: Number,
      default: 0,
    },

    tax: {
      type: Number,
      default: 0,
    },

    commission: {
      type: Number,
      default: 0,
    },

    currency: {
      type: String,
      default: "INR",
      trim: true,
    },
  },
  {
    timestamps: true,

    toJSON: { virtuals: true },

    toObject: { virtuals: true },
  },
);

// Number of nights between check-in and check-out
bookingSchema.virtual("nights").get(function () {
  if (!this.checkIn || !this.checkOut) {
    return null;
  }

  const nights = Math.round(
    (this.checkOut - this.checkIn) / (1000 * 60 * 60 * 24),
  );

  return Math.max(1, nights);
});

bookingSchema.index({ hotelId: 1, status: 1 });
bookingSchema.index({ guestId: 1, status: 1 });
bookingSchema.index({ roomId: 1, status: 1 });
bookingSchema.index(
  { hotelId: 1, reservationNo: 1 },
  {
    unique: true,
    partialFilterExpression: { reservationNo: { $type: "string" } },
  },
);
bookingSchema.index(
  { hotelId: 1, aiosellBookingId: 1 },
  {
    unique: true,
    partialFilterExpression: { aiosellBookingId: { $type: "string" } },
  },
);

function decryptRoomAllocations(doc) {
  if (!doc) return;
  const allocations = doc.roomAllocations || doc.allocatedRooms;
  if (Array.isArray(allocations)) {
    for (const room of allocations) {
      if (room && room.occupantNameEncrypted && !room.occupantName) {
        try {
          room.occupantName = decrypt(room.occupantNameEncrypted);
        } catch {
          room.occupantName = room.occupantNameEncrypted;
        }
      }
      if (room && room.occupantPhoneEncrypted && !room.occupantPhone) {
        try {
          room.occupantPhone = decrypt(room.occupantPhoneEncrypted);
        } catch {
          room.occupantPhone = room.occupantPhoneEncrypted;
        }
      }
      if (room && room.occupantEmailEncrypted && !room.occupantEmail) {
        try {
          room.occupantEmail = decrypt(room.occupantEmailEncrypted);
        } catch {
          room.occupantEmail = room.occupantEmailEncrypted;
        }
      }
      if (room && room.occupantIdTypeEncrypted && !room.occupantIdType) {
        try {
          room.occupantIdType = decrypt(room.occupantIdTypeEncrypted);
        } catch {
          room.occupantIdType = room.occupantIdTypeEncrypted;
        }
      }
      if (room && room.occupantIdNumberEncrypted && !room.occupantIdNumber) {
        try {
          room.occupantIdNumber = decrypt(room.occupantIdNumberEncrypted);
        } catch {
          room.occupantIdNumber = room.occupantIdNumberEncrypted;
        }
      }
    }
  }
}

bookingSchema.post(["find", "findOne", "findOneAndUpdate"], function (result) {
  if (!result) return;
  if (Array.isArray(result)) {
    for (const doc of result) {
      decryptRoomAllocations(doc);
    }
  } else {
    decryptRoomAllocations(result);
  }
});

export default mongoose.model("Booking", bookingSchema);
