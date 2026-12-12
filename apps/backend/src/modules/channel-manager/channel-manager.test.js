import test from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests_32chars";
process.env.MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/hotelos_test";

const {
  AIOSELL_CHANNELS,
  AIOSELL_MESSAGING_CHANNELS,
  AIOSELL_REPLY_NEEDS_ROOM_CODE,
  AIOSELL_REPLY_NEEDS_BOOKING_ID,
} = await import("./constants.js");
const { messageReplyBodySchema } =
  await import("./distribution/distribution.schemas.js");
const { normalizeRestrictionObject } =
  await import("#/shared/services/aiosell.service.js");

test("full Aiosell OTA channel list is present (not just the big three)", () => {
  assert.ok(AIOSELL_CHANNELS.length >= 25);
  for (const channel of [
    "booking.com",
    "agoda",
    "gommt",
    "expedia",
    "airbnb",
    "makemytrip",
    "goibibo",
    "vrbo",
    "google_hotels",
    "hotelbeds",
  ]) {
    assert.ok(AIOSELL_CHANNELS.includes(channel), `${channel} missing`);
  }
  assert.deepEqual(AIOSELL_MESSAGING_CHANNELS, [
    "expedia",
    "airbnb",
    "booking.com",
  ]);
  assert.ok(AIOSELL_REPLY_NEEDS_ROOM_CODE.includes("booking.com"));
  assert.ok(AIOSELL_REPLY_NEEDS_ROOM_CODE.includes("airbnb"));
  assert.ok(AIOSELL_REPLY_NEEDS_BOOKING_ID.includes("booking.com"));
  assert.ok(!AIOSELL_REPLY_NEEDS_BOOKING_ID.includes("airbnb"));
});

test("message reply schema requires channel, content, conversationId; room/booking optional", () => {
  const base = { channel: "expedia", content: "hi", conversationId: "C1" };
  assert.ok(messageReplyBodySchema.safeParse(base).success);
  assert.ok(
    messageReplyBodySchema.safeParse({ ...base, roomCode: "executive" })
      .success,
  );
  assert.ok(
    !messageReplyBodySchema.safeParse({ content: "hi", conversationId: "C1" })
      .success,
  );
});

test("restriction normalizer emits all 10 canonical keys as explicit nulls", () => {
  const result = normalizeRestrictionObject({ minimumStay: 2, unknown: 1 });
  const keys = [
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
  for (const key of keys) {
    assert.ok(Object.hasOwn(result, key), `${key} missing`);
  }
  assert.equal(result.minimumStay, 2);
  assert.equal(result.maximumStay, null);
  assert.equal(result.unknown, undefined);
});
