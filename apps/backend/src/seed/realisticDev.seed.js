import "dotenv/config";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { registerAllModels } from "#/config/models.js";
import { seedDefaultSubscriptionPlans } from "#/modules/subscriptions/services/planSeeder.service.js";
import { env } from "#/config/env.js";
import logger from "#/utils/logger.js";

import User from "#/modules/users/models/User.js";
import Hotel from "#/modules/hotels/models/Hotel.js";
import HotelSubscription from "#/modules/subscriptions/models/HotelSubscription.js";
import SubscriptionOffer from "#/modules/subscriptions/models/SubscriptionOffer.js";
import SubscriptionInvoice from "#/modules/subscriptions/models/SubscriptionInvoice.js";
import ChannelManagerConfig from "#/modules/channel-manager/config/models/ChannelManagerConfig.js";
import RoomType from "#/modules/room-types/models/RoomType.js";
import Room from "#/modules/rooms/models/Room.js";
import RatePlan from "#/modules/rate-plans/models/RatePlan.js";
import Outlet from "#/modules/outlets/models/Outlet.js";
import FoodItem from "#/modules/food-items/models/FoodItem.js";
import Table from "#/modules/tables/models/Table.js";
import Booking from "#/modules/bookings/models/Booking.js";
import ServiceRequest from "#/modules/service-requests/models/ServiceRequest.js";
import Lead from "#/modules/leads/models/Lead.js";
import BillingSettings from "#/modules/billing/models/BillingSettings.js";

const DAY_MS = 24 * 60 * 60 * 1000;

async function ensureUser({
  username,
  name,
  email,
  password,
  role,
  hotelId = null,
  ownerKey = null,
  allowedHotelIds = [],
}) {
  let user = await User.findOne({ username: username.toLowerCase() });
  if (!user) {
    user = await User.create({
      username: username.toLowerCase(),
      name,
      email: email.toLowerCase(),
      password,
      role,
      hotelId,
      ownerKey,
      allowedHotelIds,
      isActive: true,
      mustChangePassword: false,
      isDeleted: false,
    });
    logger.info({ username: user.username, role }, "Seeded user");
  } else {
    let dirty = false;
    if (hotelId && String(user.hotelId || "") !== String(hotelId)) {
      user.hotelId = hotelId;
      dirty = true;
    }
    if (ownerKey && user.ownerKey !== ownerKey) {
      user.ownerKey = ownerKey;
      dirty = true;
    }
    if (allowedHotelIds.length > 0) {
      const existing = new Set((user.allowedHotelIds || []).map(String));
      for (const hid of allowedHotelIds) {
        if (!existing.has(String(hid))) {
          user.allowedHotelIds.push(hid);
          dirty = true;
        }
      }
    }
    if (!user.isActive || user.isDeleted) {
      user.isActive = true;
      user.isDeleted = false;
      dirty = true;
    }
    if (dirty) await user.save();
  }
  return user;
}

async function ensureHotel({
  hotelCode,
  name,
  email,
  phone = "+91 9876543210",
  city = "Bengaluru",
  state = "Karnataka",
  status = "ACTIVE",
  planCode = "HOTELOS_PMS_GROWTH",
  ownerKey = null,
  aiosellHotelCode = null,
  startDate,
  endDate,
}) {
  let hotel = await Hotel.findOne({ hotelCode: hotelCode.toUpperCase() });
  if (!hotel) {
    hotel = await Hotel.create({
      hotelCode: hotelCode.toUpperCase(),
      name,
      email: email.toLowerCase(),
      phone,
      address: "100 MG Road",
      city,
      state,
      pincode: "560001",
      country: "India",
      currency: "INR",
      status,
      planCode,
      ownerKey,
      aiosellHotelCode,
      subscriptionStartDate: startDate,
      subscriptionEndDate: endDate,
    });
    logger.info({ hotelCode: hotel.hotelCode }, "Seeded hotel");
  } else {
    let dirty = false;
    if (ownerKey && hotel.ownerKey !== ownerKey) {
      hotel.ownerKey = ownerKey;
      dirty = true;
    }
    if (hotel.status !== status) {
      hotel.status = status;
      dirty = true;
    }
    if (aiosellHotelCode && hotel.aiosellHotelCode !== aiosellHotelCode) {
      hotel.aiosellHotelCode = aiosellHotelCode;
      dirty = true;
    }
    if (dirty) await hotel.save();
  }
  return hotel;
}

async function ensureSubscription({
  hotelId,
  pmsPlanCode = null,
  posPlanCode = null,
  posOutletCount = 0,
  billingCycle = "MONTHLY",
  status = "ACTIVE",
  startDate,
  endDate,
  assignedBy = null,
}) {
  return HotelSubscription.findOneAndUpdate(
    { hotelId },
    {
      $set: {
        pmsPlanCode,
        posPlanCode,
        posOutletCount,
        billingCycle,
        status,
        activationMode: "DIRECT_ADMIN",
        startDate,
        endDate,
        assignedBy,
      },
    },
    { upsert: true, new: true },
  );
}

async function ensureBasicHotelInventory(
  hotel,
  { prefix = "STD", roomCount = 2 } = {},
) {
  const roomCode = "standard";
  const rt = await RoomType.findOneAndUpdate(
    { hotelId: hotel._id, roomCode },
    {
      $setOnInsert: {
        hotelId: hotel._id,
        roomCode,
        name: "Standard Deluxe",
        description: "Comfortable room with Wi-Fi and workspace",
        count: roomCount,
        active: true,
        minOccupancy: 1,
        maxOccupancy: 2,
        channelSyncStatus: "completed",
      },
    },
    { upsert: true, new: true },
  );

  for (let i = 1; i <= roomCount; i += 1) {
    const roomNumber = `${prefix}-${String(i).padStart(2, "0")}`;
    await Room.findOneAndUpdate(
      { hotelId: hotel._id, roomNumber },
      {
        $setOnInsert: {
          hotelId: hotel._id,
          roomNumber,
          type: rt.name,
          roomCode,
          status: "available",
          rate: 2999,
          floor: 1,
          channelSyncStatus: "completed",
          channelVerified: true,
        },
      },
      { upsert: true },
    );
  }

  await RatePlan.findOneAndUpdate(
    { hotelId: hotel._id, ratePlanCode: "standard-s-ep" },
    {
      $setOnInsert: {
        hotelId: hotel._id,
        name: "Standard Single Room Only",
        ratePlanCode: "standard-s-ep",
        roomCode,
        roomType: rt.name,
        rate: 2999,
        occupancy: "single",
        mealPlan: "EP",
        isActive: true,
        channelSyncStatus: "completed",
      },
    },
    { upsert: true },
  );
}

async function run() {
  // This seed creates known-credential admin accounts and PAID subscriptions.
  // It must never be executable against a production database.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "realisticDev.seed.js is a development-only seed and refuses to run when NODE_ENV=production",
    );
  }
  logger.warn(
    "Running DEVELOPMENT-ONLY realistic seed — do not use against production data",
  );

  await mongoose.connect(process.env.MONGODB_URI);
  registerAllModels();
  await seedDefaultSubscriptionPlans();

  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * DAY_MS);
  const in7Days = new Date(now.getTime() + 7 * DAY_MS);
  const ago2Days = new Date(now.getTime() - 2 * DAY_MS);
  const ago15Days = new Date(now.getTime() - 15 * DAY_MS);
  const ago45Days = new Date(now.getTime() - 45 * DAY_MS);

  // 1. Ensure Super Admin
  const seededSuperAdminPassword =
    process.env.SUPER_ADMIN_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  if (!process.env.SUPER_ADMIN_PASSWORD) {
    logger.warn(
      { password: seededSuperAdminPassword },
      "DEV SEED: generated a random SUPER_ADMIN password (set SUPER_ADMIN_PASSWORD to control it)",
    );
  }
  const superAdmin = await ensureUser({
    username: "superadmin",
    name: "Super Admin",
    email: "contact.omnivera@gmail.com",
    password: seededSuperAdminPassword,
    role: "SUPER_ADMIN",
  });

  // 2. Ensure ChannelManagerConfig exists
  const existingCm = await ChannelManagerConfig.findOne();
  if (!existingCm) {
    await ChannelManagerConfig.create({
      pmsSlug: env.aiosell?.pmsSlug || "sample-pms",
      username: env.aiosell?.partnerUsername || "aiosell",
      password:
        env.aiosell?.partnerPassword ||
        crypto.randomBytes(18).toString("base64url"),
      baseUrl: env.aiosell?.baseUrl || "https://live.aiosell.com/api/v2/cm",
      isEnabled: true,
    });
  }

  // 3. Primary Hotel (Stayscape Dev) + Secondary Enterprise Property for Property Switcher
  const ownerKey = "subadmin@stayscape.dev";
  const primaryHotel = await ensureHotel({
    hotelCode: "STAYSCAPE",
    name: "Stayscape Dev",
    email: "ops@stayscape.dev",
    status: "ACTIVE",
    planCode: "HOTELOS_PMS_GROWTH",
    ownerKey,
    aiosellHotelCode: "sandbox-pms",
    startDate: ago2Days,
    endDate: in30Days,
  });

  const enterpriseHotel = await ensureHotel({
    hotelCode: "STAYENT",
    name: "Stayscape Enterprise Annex",
    email: "enterprise@stayscape.dev",
    city: "Mumbai",
    state: "Maharashtra",
    status: "ACTIVE",
    planCode: "HOTELOS_PMS_ENTERPRISE",
    ownerKey,
    aiosellHotelCode: "sandbox-pms",
    startDate: ago2Days,
    endDate: in30Days,
  });

  await ensureSubscription({
    hotelId: primaryHotel._id,
    pmsPlanCode: "HOTELOS_PMS_GROWTH",
    posPlanCode: "HOTELOS_POS",
    posOutletCount: 1,
    status: "ACTIVE",
    startDate: ago2Days,
    endDate: in30Days,
    assignedBy: superAdmin._id,
  });

  await ensureSubscription({
    hotelId: enterpriseHotel._id,
    pmsPlanCode: "HOTELOS_PMS_ENTERPRISE",
    posPlanCode: "HOTELOS_POS",
    posOutletCount: 2,
    status: "ACTIVE",
    startDate: ago2Days,
    endDate: in30Days,
    assignedBy: superAdmin._id,
  });

  await ensureBasicHotelInventory(enterpriseHotel, {
    prefix: "ENT",
    roomCount: 3,
  });

  // Sub-admin, Receptionist, Kitchen on Primary Hotel
  const subAdminPassword =
    process.env.SUB_ADMIN_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  const subResPassword =
    process.env.SUB_RES_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  const subKitchenPassword =
    process.env.SUB_KITCHEN_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  if (!process.env.SUB_ADMIN_PASSWORD) {
    logger.warn(
      { password: subAdminPassword },
      "DEV SEED: generated a random subadmin password (set SUB_ADMIN_PASSWORD to control it)",
    );
  }
  await ensureUser({
    username: "subadmin",
    name: "Sub Admin",
    email: ownerKey,
    password: subAdminPassword,
    role: "SUB_ADMIN",
    hotelId: primaryHotel._id,
    ownerKey,
    allowedHotelIds: [primaryHotel._id, enterpriseHotel._id],
  });
  await ensureUser({
    username: "sub_res",
    name: "Front Desk Receptionist",
    email: "reception@stayscape.dev",
    password: subResPassword,
    role: "RECEPTIONIST",
    hotelId: primaryHotel._id,
  });
  await ensureUser({
    username: "sub_kitchen",
    name: "Kitchen Chef",
    email: "kitchen@stayscape.dev",
    password: subKitchenPassword,
    role: "KITCHEN",
    hotelId: primaryHotel._id,
  });

  // 4. Primary Hotel Outlet, Menu, Tables, Checked-in Guest & ServiceRequest
  await Outlet.findOneAndUpdate(
    { hotelId: primaryHotel._id, code: "MAIN" },
    {
      $setOnInsert: {
        hotelId: primaryHotel._id,
        name: "Main Dining Hall",
        code: "MAIN",
        type: "RESTAURANT",
        description: "All-day dining and room service",
        isActive: true,
      },
    },
    { upsert: true },
  );

  const sampleFoods = [
    {
      name: "Masala Dosa",
      price: 220,
      category: "Breakfast",
      foodType: "veg",
      isVeg: true,
    },
    {
      name: "Paneer Tikka",
      price: 340,
      category: "Starters",
      foodType: "veg",
      isVeg: true,
    },
    {
      name: "Butter Chicken",
      price: 420,
      category: "Main Course",
      foodType: "non-veg",
      isVeg: false,
    },
  ];
  for (const item of sampleFoods) {
    await FoodItem.findOneAndUpdate(
      { hotelId: primaryHotel._id, name: item.name },
      {
        $setOnInsert: {
          ...item,
          hotelId: primaryHotel._id,
          isRoomServiceAvailable: true,
          isAvailable: true,
        },
      },
      { upsert: true },
    );
  }

  for (const num of ["T-01", "T-02"]) {
    await Table.findOneAndUpdate(
      { hotelId: primaryHotel._id, tableNumber: num },
      {
        $setOnInsert: {
          hotelId: primaryHotel._id,
          tableNumber: num,
          seats: 4,
          status: "AVAILABLE",
        },
      },
      { upsert: true },
    );
  }

  await BillingSettings.findOneAndUpdate(
    { hotelId: primaryHotel._id },
    { $setOnInsert: { hotelId: primaryHotel._id } },
    { upsert: true },
  );

  // Ensure QA Guest with an active checked-in stay
  const qaGuestPassword =
    process.env.QA_GUEST_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  if (!process.env.QA_GUEST_PASSWORD) {
    logger.warn(
      { password: qaGuestPassword },
      "DEV SEED: generated a random qa_guest password (set QA_GUEST_PASSWORD to control it)",
    );
  }
  const qaGuest = await ensureUser({
    username: "qa_guest",
    name: "QA Checked-In Guest",
    email: "qa.guest@stayscape.dev",
    password: qaGuestPassword,
    role: "GUEST",
    hotelId: primaryHotel._id,
  });

  let guestBooking = await Booking.findOne({
    hotelId: primaryHotel._id,
    guestId: qaGuest._id,
    status: "checked-in",
  });
  if (!guestBooking) {
    let targetRoom = await Room.findOne({
      hotelId: primaryHotel._id,
      status: "available",
    });
    if (!targetRoom) {
      targetRoom = await Room.create({
        hotelId: primaryHotel._id,
        roomNumber: "QA-101",
        type: "EXECUTIVE",
        roomCode: "executive",
        status: "occupied",
        rate: 2899,
        floor: 1,
        channelSyncStatus: "completed",
        channelVerified: true,
        currentGuest: qaGuest.name,
        checkIn: ago2Days,
        checkOut: in7Days,
      });
    } else {
      targetRoom.status = "occupied";
      targetRoom.currentGuest = qaGuest.name;
      targetRoom.checkIn = ago2Days;
      targetRoom.checkOut = in7Days;
      await targetRoom.save();
    }

    guestBooking = await Booking.create({
      reservationNo: "STAYSCAPE-QA-001",
      source: "DIRECT",
      guestId: qaGuest._id,
      hotelId: primaryHotel._id,
      roomId: targetRoom._id,
      roomTypeCode: targetRoom.roomCode || "executive",
      checkIn: ago2Days,
      checkOut: in7Days,
      status: "checked-in",
      channel: "Direct",
      totalAmountBeforeTax: 5798,
      tax: 696,
      currency: "INR",
      paymentStatus: "unpaid",
    });
  }

  const existingSr = await ServiceRequest.findOne({
    hotelId: primaryHotel._id,
    guestId: qaGuest._id,
  });
  if (!existingSr) {
    await ServiceRequest.create({
      hotelId: primaryHotel._id,
      guestId: qaGuest._id,
      roomId: guestBooking.roomId,
      type: "HOUSEKEEPING",
      description: "Extra bath towels and evening turndown service",
      priority: "normal",
      status: "REQUESTED",
    });
  }

  // 5. Starter Plan Hotel
  const starterHotel = await ensureHotel({
    hotelCode: "QASTART",
    name: "QA Starter Inn",
    email: "starter@hotelos.dev",
    status: "ACTIVE",
    planCode: "HOTELOS_PMS_STARTER",
    startDate: ago2Days,
    endDate: in30Days,
  });
  await ensureSubscription({
    hotelId: starterHotel._id,
    pmsPlanCode: "HOTELOS_PMS_STARTER",
    status: "ACTIVE",
    startDate: ago2Days,
    endDate: in30Days,
    assignedBy: superAdmin._id,
  });
  await ensureBasicHotelInventory(starterHotel, {
    prefix: "STR",
    roomCount: 2,
  });
  const starterSubPassword =
    process.env.STARTER_SUB_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  await ensureUser({
    username: "starter_sub",
    name: "Starter Owner",
    email: "starter.owner@hotelos.dev",
    password: starterSubPassword,
    role: "SUB_ADMIN",
    hotelId: starterHotel._id,
    allowedHotelIds: [starterHotel._id],
  });

  // 6. POS-Only Restaurant
  const posHotel = await ensureHotel({
    hotelCode: "QAPOS",
    name: "QA Bistro POS Only",
    email: "pos@hotelos.dev",
    status: "ACTIVE",
    planCode: "HOTELOS_POS",
    startDate: ago2Days,
    endDate: in30Days,
  });
  await ensureSubscription({
    hotelId: posHotel._id,
    posPlanCode: "HOTELOS_POS",
    posOutletCount: 1,
    status: "ACTIVE",
    startDate: ago2Days,
    endDate: in30Days,
    assignedBy: superAdmin._id,
  });
  await Outlet.findOneAndUpdate(
    { hotelId: posHotel._id, code: "BISTRO" },
    {
      $setOnInsert: {
        hotelId: posHotel._id,
        name: "QA Bistro Outlet",
        code: "BISTRO",
        type: "RESTAURANT",
        isActive: true,
      },
    },
    { upsert: true },
  );
  const posSubPassword =
    process.env.POS_SUB_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  const posResPassword =
    process.env.POS_RES_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  await ensureUser({
    username: "pos_sub",
    name: "POS Owner",
    email: "pos.owner@hotelos.dev",
    password: posSubPassword,
    role: "SUB_ADMIN",
    hotelId: posHotel._id,
    allowedHotelIds: [posHotel._id],
  });
  await ensureUser({
    username: "pos_res",
    name: "POS Blocked Receptionist",
    email: "pos.res@hotelos.dev",
    password: posResPassword,
    role: "RECEPTIONIST",
    hotelId: posHotel._id,
  });

  // 7. Expiring Soon, Grace & Expired Properties
  const expiringHotel = await ensureHotel({
    hotelCode: "QAEXPIR",
    name: "QA Expiring Soon Resort",
    email: "expiring@hotelos.dev",
    status: "ACTIVE",
    planCode: "HOTELOS_PMS_GROWTH",
    startDate: ago45Days,
    endDate: in7Days,
  });
  await ensureSubscription({
    hotelId: expiringHotel._id,
    pmsPlanCode: "HOTELOS_PMS_GROWTH",
    status: "ACTIVE",
    startDate: ago45Days,
    endDate: in7Days,
    assignedBy: superAdmin._id,
  });
  const expiringSubPassword =
    process.env.EXPIRING_SUB_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  await ensureUser({
    username: "expiring_sub",
    name: "Expiring Owner",
    email: "expiring@hotelos.dev",
    password: expiringSubPassword,
    role: "SUB_ADMIN",
    hotelId: expiringHotel._id,
    allowedHotelIds: [expiringHotel._id],
  });

  const graceHotel = await ensureHotel({
    hotelCode: "QAGRACE",
    name: "QA Grace Lodge",
    email: "grace@hotelos.dev",
    status: "ACTIVE",
    planCode: "HOTELOS_PMS_STARTER",
    startDate: ago45Days,
    endDate: ago2Days,
  });
  await ensureSubscription({
    hotelId: graceHotel._id,
    pmsPlanCode: "HOTELOS_PMS_STARTER",
    status: "ACTIVE",
    startDate: ago45Days,
    endDate: ago2Days,
    assignedBy: superAdmin._id,
  });
  const graceSubPassword =
    process.env.GRACE_SUB_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  await ensureUser({
    username: "grace_sub",
    name: "Grace Owner",
    email: "grace@hotelos.dev",
    password: graceSubPassword,
    role: "SUB_ADMIN",
    hotelId: graceHotel._id,
    allowedHotelIds: [graceHotel._id],
  });

  const expiredHotel = await ensureHotel({
    hotelCode: "QAEXP",
    name: "QA Expired Suites",
    email: "expired@hotelos.dev",
    status: "INACTIVE",
    planCode: "HOTELOS_PMS_STARTER",
    startDate: ago45Days,
    endDate: ago15Days,
  });
  await ensureSubscription({
    hotelId: expiredHotel._id,
    pmsPlanCode: "HOTELOS_PMS_STARTER",
    status: "EXPIRED",
    startDate: ago45Days,
    endDate: ago15Days,
    assignedBy: superAdmin._id,
  });
  const expiredSubPassword =
    process.env.EXPIRED_SUB_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  const expiredResPassword =
    process.env.EXPIRED_RES_PASSWORD ||
    crypto.randomBytes(18).toString("base64url");
  await ensureUser({
    username: "expired_sub",
    name: "Expired Owner",
    email: "expired@hotelos.dev",
    password: expiredSubPassword,
    role: "SUB_ADMIN",
    hotelId: expiredHotel._id,
    allowedHotelIds: [expiredHotel._id],
  });
  await ensureUser({
    username: "expired_res",
    name: "Expired Receptionist",
    email: "expired.res@hotelos.dev",
    password: expiredResPassword,
    role: "RECEPTIONIST",
    hotelId: expiredHotel._id,
  });

  // 8. Sample Offer, Invoice & Lead
  await SubscriptionOffer.findOneAndUpdate(
    { code: "WELCOME15" },
    {
      $setOnInsert: {
        code: "WELCOME15",
        name: "Welcome 15% Off",
        description: "15% discount on HotelOS plans",
        discountType: "PERCENT",
        discountValue: 15,
        applicablePlanCodes: [],
        isActive: true,
      },
    },
    { upsert: true },
  );

  const existingInv = await SubscriptionInvoice.findOne({
    hotelId: primaryHotel._id,
    status: "PAID",
  });
  if (!existingInv) {
    const primarySub = await HotelSubscription.findOne({
      hotelId: primaryHotel._id,
    });
    await SubscriptionInvoice.create({
      invoiceNumber: "INV-SEED-2026-0001",
      hotelId: primaryHotel._id,
      subscriptionId: primarySub._id,
      pmsPlanCode: "HOTELOS_PMS_GROWTH",
      posPlanCode: "HOTELOS_POS",
      posOutletCount: 1,
      billingCycle: "MONTHLY",
      intent: "NEW",
      lineItems: [
        {
          description: "HotelOS PMS – Growth (Monthly)",
          planCode: "HOTELOS_PMS_GROWTH",
          quantity: 1,
          unitPrice: 7999,
          amount: 7999,
        },
        {
          description: "HotelOS POS × 1 Outlet(s) (Monthly)",
          planCode: "HOTELOS_POS",
          quantity: 1,
          unitPrice: 2999,
          amount: 2999,
        },
      ],
      subtotal: 10998,
      discountAmount: 0,
      gstPercent: 18,
      gstAmount: 1979.64,
      totalAmount: 12977.64,
      gateway: "OFFLINE",
      cfPaymentId: "SEED-TXN-001",
      status: "PAID",
      paidAt: ago2Days,
      periodStart: ago2Days,
      periodEnd: in30Days,
    });
  }

  await Lead.findOneAndUpdate(
    { email: "nexus.lead@example.com" },
    {
      $setOnInsert: {
        name: "Rohan Mehta",
        email: "nexus.lead@example.com",
        phone: "+91 9820011223",
        businessType: "BOTH",
        planCode: "NEXUS_PMS",
        purpose: "NEXUS_QUOTE",
        rooms: 45,
        outlets: 2,
        devices: 6,
        message:
          "Interested in Nexus PMS + POS hardware bundle for 45-room property.",
        source: "marketing",
        status: "NEW",
      },
    },
    { upsert: true },
  );

  logger.info("Realistic multi-tenant dev seed completed successfully.");
  await mongoose.disconnect();
}

run().catch((err) => {
  logger.error(err, "Realistic dev seed failed");
  process.exit(1);
});
