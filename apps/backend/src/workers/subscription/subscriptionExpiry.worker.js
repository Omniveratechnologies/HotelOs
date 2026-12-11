import HotelSubscription from "#/modules/subscriptions/models/HotelSubscription.js";
import SubscriptionPlan from "#/modules/subscriptions/models/SubscriptionPlan.js";
import Hotel from "#/modules/hotels/models/Hotel.js";
import User from "#/modules/users/models/User.js";
import { redisConnection } from "#/config/redis.js";
import { sendSubscriptionRenewalEmail } from "#/shared/services/email.service.js";
import logger from "#/utils/logger.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const EXPIRY_WARNING_DAYS = 14;
const LOCK_KEY = "lock:subscription:expiry_reconcile";
const LOCK_TTL_MS = 55 * 60 * 1000; // under 1 hour, so one run finishes before next

function computePeriodEnd(startDate, billingCycle) {
  const end = new Date(startDate);
  if (billingCycle === "ANNUAL") end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  return end;
}

async function ownerForHotel(hotel) {
  return User.findOne({
    role: "SUB_ADMIN",
    isActive: true,
    $or: [
      { hotelId: hotel._id },
      ...(hotel.ownerKey ? [{ ownerKey: hotel.ownerKey }] : []),
    ],
  })
    .select("name email")
    .lean();
}

async function acquireLock() {
  const acquired = await redisConnection.set(
    LOCK_KEY,
    "1",
    "PX",
    LOCK_TTL_MS,
    "NX",
  );
  return acquired === "OK";
}

async function releaseLock() {
  await redisConnection.del(LOCK_KEY);
}

async function reconcileOne(sub, plansByCode, now) {
  const pmsPlan = plansByCode.get(sub.pmsPlanCode);
  const posPlan = plansByCode.get(sub.posPlanCode);
  const graceDays = Math.max(
    0,
    Number(pmsPlan?.graceDays ?? posPlan?.graceDays ?? 0),
  );
  const endDate = sub.endDate ? new Date(sub.endDate) : null;
  if (!endDate) return null;

  // Apply a queued downgrade at the exact moment the paid period ends.
  if (
    sub.queuedPlan?.effectiveFrom &&
    now >= new Date(sub.queuedPlan.effectiveFrom) &&
    sub.status !== "EXPIRED"
  ) {
    const q = sub.queuedPlan;
    sub.pmsPlanCode = q.pmsPlanCode || null;
    sub.posPlanCode = q.posPlanCode || null;
    sub.posOutletCount = q.posOutletCount || 0;
    sub.billingCycle = q.billingCycle || sub.billingCycle;
    sub.endDate = computePeriodEnd(new Date(q.effectiveFrom), sub.billingCycle);
    // Sync the hotel's plan code/dates so entitlement reads stay consistent.
    const hotel = await Hotel.findById(sub.hotelId).lean();
    if (hotel) {
      await Hotel.updateOne(
        { _id: hotel._id },
        {
          $set: {
            planCode: q.pmsPlanCode || hotel.planCode,
            subscriptionStartDate: new Date(),
            subscriptionEndDate: sub.endDate,
          },
        },
      );
    }
    // Reactivate the subscription now that the queued plan took effect.
    sub.status = "ACTIVE";
    sub.queuedPlan = undefined;
    sub.renewalNotifiedAt = null;
    await sub.save();
    logger.info(
      { subscriptionId: String(sub._id) },
      "Queued downgrade applied; subscription reactivated",
    );
    return null;
  }

  const graceEndsAt = new Date(endDate);
  graceEndsAt.setDate(graceEndsAt.getDate() + graceDays);

  if (now < endDate) {
    const days = Math.ceil((endDate.getTime() - now.getTime()) / DAY);
    if (
      days <= EXPIRY_WARNING_DAYS &&
      days > 0 &&
      !sub.renewalNotifiedAt &&
      !["CANCELLED", "SUSPENDED"].includes(sub.status)
    ) {
      const hotel = await Hotel.findById(sub.hotelId).lean();
      const owner = hotel ? await ownerForHotel(hotel) : null;
      if (owner?.email) {
        try {
          await sendSubscriptionRenewalEmail({
            email: owner.email,
            name: owner.name,
            endDate,
            daysRemaining: days,
          });
        } catch (err) {
          logger.warn({ err: err.message }, "Renewal reminder email failed");
        }
      }
      await HotelSubscription.updateOne(
        { _id: sub._id },
        { $set: { renewalNotifiedAt: now } },
      );
    }
    return null;
  }

  if (now < graceEndsAt) {
    if (sub.status !== "GRACE") {
      await HotelSubscription.updateOne(
        {
          _id: sub._id,
          status: { $nin: ["CANCELLED", "EXPIRED", "SUSPENDED"] },
        },
        { $set: { status: "GRACE" } },
      );
    }
    return null;
  }

  // Past grace: expire and mark hotel inactive. Skip PENDING_PAYMENT —
  // those are handled by the payment webhook, not by the expiry worker.
  if (sub.status === "PENDING_PAYMENT") return null;
  if (["EXPIRED", "CANCELLED"].includes(sub.status)) return null;

  await HotelSubscription.updateOne(
    { _id: sub._id },
    { $set: { status: "EXPIRED", expiryNotifiedAt: now } },
  );
  const hotel = await Hotel.findById(sub.hotelId).lean();
  if (hotel) {
    await Hotel.updateOne({ _id: hotel._id }, { $set: { status: "INACTIVE" } });
    const owner = await ownerForHotel(hotel);
    if (owner?.email) {
      try {
        await sendSubscriptionRenewalEmail({
          email: owner.email,
          name: owner.name,
          endDate,
          daysRemaining: 0,
          expired: true,
          graceEndsAt,
        });
      } catch (err) {
        logger.warn({ err: err.message }, "Expiry email failed");
      }
    }
  }
  logger.info(
    { subscriptionId: String(sub._id), hotelId: String(sub.hotelId) },
    "Subscription expired after grace period",
  );
  return sub._id;
}

export async function reconcileSubscriptions() {
  // Distributed lock so multiple backend instances don't reconcile the same
  // subscriptions concurrently and double-expire or double-email owners.
  const hasLock = await acquireLock();
  if (!hasLock) {
    logger.info(
      "Expiry reconcile already running on another instance; skipping.",
    );
    return { checked: 0, expired: 0, lockedOut: true };
  }

  try {
    const now = new Date();
    const subs = await HotelSubscription.find({
      status: { $in: ["ACTIVE", "TRIAL", "GRACE"] },
    }).lean();
    if (!subs.length) return { checked: 0, expired: 0 };

    const plans = await SubscriptionPlan.find({
      code: {
        $in: [
          ...new Set(
            subs.flatMap((s) => [s.pmsPlanCode, s.posPlanCode]).filter(Boolean),
          ),
        ],
      },
    }).lean();
    const plansByCode = new Map(plans.map((p) => [p.code, p]));

    let expired = 0;
    for (const raw of subs) {
      const sub = await HotelSubscription.findById(raw._id);
      const newlyExpired = await reconcileOne(sub, plansByCode, now);
      if (newlyExpired) expired += 1;
    }
    return { checked: subs.length, expired };
  } finally {
    await releaseLock();
  }
}

export function initSubscriptionExpiryWorker() {
  const timer = setInterval(() => {
    reconcileSubscriptions().catch((err) => {
      logger.error({ err }, "Subscription expiry reconciliation failed");
    });
  }, HOUR);
  timer.unref();

  reconcileSubscriptions().catch((err) => {
    logger.error({ err }, "Startup subscription reconciliation failed");
  });

  return {
    close: async () => {
      clearInterval(timer);
      try {
        await releaseLock();
      } catch {
        // best effort
      }
    },
  };
}
