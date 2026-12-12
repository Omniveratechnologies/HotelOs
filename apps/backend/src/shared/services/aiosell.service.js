import ChannelManagerConfig from "#/modules/channel-manager/config/models/ChannelManagerConfig.js";
import logger from "#/utils/logger.js";

// Credentials and baseUrl come ONLY from the DB-backed ChannelManagerConfig
// singleton (managed by SUPER_ADMIN via the config API, password select:false).
// No env vars required. The DB lookup is cached for a short TTL so Aiosell
// calls don't hit Mongo on every request; invalidateConfigCache() forces a
// refresh after the config is updated.
// Every call returns `{ ok: true, data }` or `{ ok: false, error }` — never
// throws.

const CONFIG_CACHE_TTL_MS = 5 * 60 * 1000;

let cachedClient = null;
let cachedAt = 0;

function invalidateConfigCache() {
  cachedClient = null;
  cachedAt = 0;
}

async function resolveClient() {
  const now = Date.now();

  if (cachedClient && now - cachedAt < CONFIG_CACHE_TTL_MS) {
    return cachedClient.isEnabled
      ? { ok: true, client: cachedClient }
      : { ok: false, error: "Channel manager disabled" };
  }

  const config = await ChannelManagerConfig.findOne().select("+password");

  if (!config) {
    invalidateConfigCache();
    return { ok: false, error: "Aiosell not configured" };
  }

  cachedClient = {
    baseUrl: config.baseUrl,
    pmsSlug: config.pmsSlug,
    isEnabled: config.isEnabled,
    authHeader:
      "Basic " +
      Buffer.from(`${config.username}:${config.password}`).toString("base64"),
  };
  cachedAt = now;

  if (!cachedClient.isEnabled) {
    return { ok: false, error: "Channel manager disabled" };
  }

  return { ok: true, client: cachedClient };
}

async function request(path, body) {
  let resolved;
  try {
    resolved = await resolveClient();
  } catch (error) {
    logger.error(error, "Aiosell client resolution failed");
    return { ok: false, error: "Aiosell client resolution failed" };
  }

  if (!resolved.ok) return resolved;

  const { baseUrl, pmsSlug, authHeader } = resolved.client;

  // Aiosell rate-limits to 40 calls/minute per hotel across all endpoints and
  // returns 429 on overflow. Retry a bounded number of times with backoff so a
  // burst of distribution updates doesn't silently fail.
  const MAX_RATE_LIMIT_RETRIES = 3;
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(`${baseUrl}${path}/${pmsSlug}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json().catch(() => null);

      if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
        const retryAfter = Number(response.headers.get("retry-after"));
        const delayMs =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : Math.min(1000 * 2 ** attempt, 8000);
        logger.warn(
          { path, attempt: attempt + 1, delayMs },
          "Aiosell 429 rate limit — backing off before retry",
        );
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      if (!response.ok) {
        logger.error(
          { status: response.status, path, data },
          "Aiosell API error",
        );
        return { ok: false, status: response.status, error: data };
      }

      return { ok: true, data };
    } catch (error) {
      logger.error(error, "Aiosell API request failed");
      return { ok: false, error: error.message };
    }
  }
}

const CANONICAL_RESTRICTION_KEYS = [
  "stopSell",
  "minimumStay",
  "maximumStay",
  "closeOnArrival",
  "closeOnDeparture",
  "minimumStayArrival",
  "maximumStayArrival",
  "exactStayArrival",
  "minimumAdvanceReservation",
  "maximumAdvanceReservation",
];

export function normalizeRestrictionObject(source = {}) {
  const out = {};
  for (const key of CANONICAL_RESTRICTION_KEYS) {
    out[key] = source[key] !== undefined ? source[key] : null;
  }
  return out;
}

function normalizeInventoryRestrictionUpdates(updates = []) {
  return updates.map((u) => ({
    startDate: u.startDate,
    endDate: u.endDate,
    rooms: (u.rooms || []).map((r) => ({
      roomCode: r.roomCode,
      restrictions: normalizeRestrictionObject(r.restrictions || r),
    })),
  }));
}

function normalizeRateRestrictionUpdates(updates = []) {
  return updates.map((u) => ({
    startDate: u.startDate,
    endDate: u.endDate,
    rates: (u.rates || []).map((r) => ({
      roomCode: r.roomCode,
      ...(r.rateplanCode ? { rateplanCode: r.rateplanCode } : {}),
      restrictions: normalizeRestrictionObject(r.restrictions || r),
    })),
  }));
}

async function pushInventory(hotelCode, updates) {
  return request("/update", { hotelCode, updates });
}

async function pushRates(hotelCode, updates) {
  return request("/update-rates", { hotelCode, updates });
}

async function pushInventoryRestrictions(
  hotelCode,
  updates,
  toChannels = ["booking.com", "agoda", "gommt"],
) {
  return request("/update", {
    hotelCode,
    toChannels,
    updates: normalizeInventoryRestrictionUpdates(updates),
  });
}

async function pushRateRestrictions(
  hotelCode,
  updates,
  toChannels = ["booking.com", "agoda", "gommt"],
) {
  return request("/update-rates", {
    hotelCode,
    toChannels,
    updates: normalizeRateRestrictionUpdates(updates),
  });
}

async function markNoShow(hotelCode, bookingId, channel) {
  return request("/marknoshow", { hotelCode, bookingId, channel });
}

async function pushChannelMultiplier(hotelCode, multiplier, channels) {
  return request("/channel_multiplier", { hotelCode, multiplier, channels });
}

// Pull the FULL property mapping for one hotel from Aiosell. Unlike the POST
// endpoints, property_details is a GET keyed by the PROPERTY slug in the path
// with the PARTNER id passed as a query param (the reverse of the push URLs):
//   GET {baseUrl}/property_details/{hotelCode}?partnerId={pmsSlug}
// The sandbox currently returns the shape:
//   { hotel_id, hotel_name, currency, timezone, address, contact,
//     rooms: [{ room_id, room_name, count, active, min_occ, max_occ,
//               rateplans: [{ rateplan_id, rateplan_name, occupancy,
//                             no_of_meals, extra_adult }] }] }
export async function fetchPropertyDetails(hotelCode) {
  let resolved;
  try {
    resolved = await resolveClient();
  } catch (error) {
    logger.error(error, "Aiosell client resolution failed");
    return { ok: false, error: "Aiosell client resolution failed" };
  }

  if (!resolved.ok) return resolved;

  const { baseUrl, pmsSlug, authHeader } = resolved.client;
  const url = `${baseUrl}/property_details/${hotelCode}?partnerId=${pmsSlug}`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Authorization: authHeader },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      logger.error(
        { status: response.status, url, data },
        "Aiosell property_details error",
      );
      return { ok: false, status: response.status, error: data };
    }

    return { ok: true, data };
  } catch (error) {
    logger.error(error, "Aiosell property_details request failed");
    return { ok: false, error: error.message };
  }
}

async function fetchInventory(hotelCode, startDate, endDate) {
  return request("/data", { type: "inventory", hotelCode, startDate, endDate });
}

async function fetchRates(hotelCode, startDate, endDate) {
  return request("/data", { type: "rates", hotelCode, startDate, endDate });
}

async function fetchReservations(hotelCode, startDate, endDate) {
  return request("/data", {
    type: "reservation",
    hotelCode,
    startDate,
    endDate,
  });
}

// Send a reply to an OTA guest conversation. Aiosell forwards it to the OTA.
// Reply to a message received on the Message Webhook using the same channel
// and conversation_id. Booking.com/Airbnb require room_code; Booking.com also
// requires booking_id.
async function sendMessageReply({
  channel,
  content,
  hotelCode,
  conversationId,
  roomCode = null,
  bookingId = null,
}) {
  const body = {
    channel,
    content,
    hotel_code: hotelCode,
    conversation_id: conversationId,
  };
  if (roomCode) body.room_code = roomCode;
  if (bookingId) body.booking_id = bookingId;
  return request("/message-reply", body);
}

const aiosell = {
  invalidateConfigCache,
  pushInventory,
  pushRates,
  pushInventoryRestrictions,
  pushRateRestrictions,
  markNoShow,
  pushChannelMultiplier,
  fetchPropertyDetails,
  fetchInventory,
  fetchRates,
  fetchReservations,
  sendMessageReply,
};

export default aiosell;
