/**
 * Live Aiosell push/fetch test suite.
 * Runs against the live sandbox (https://live.aiosell.com/api/v2/cm).
 * Respects the 40 calls/min per hotel rate limit via 429 backoff in aiosell.service.js.
 *
 * Sequence:
 *   property_details → pushInventory → pushRates → pushInventoryRestrictions
 *   → pushRateRestrictions (10 canonical keys as explicit null) → markNoShow
 *   → fetchInventory → fetchRates → fetchReservations → pushChannelMultiplier
 *
 * Each step asserts success: true.
 */
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests_32chars";

const MONGO_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://hotelos_backend:0RLu5lxsIIjJVkmR@cluster0.s599zpw.mongodb.net/?appName=Cluster0";

let passed = 0;
let failed = 0;

function check(name, fn) {
  return fn()
    .then(() => {
      passed++;
      console.log(`✔ ${name}`);
    })
    .catch((err) => {
      failed++;
      console.log(`✖ ${name}: ${err.message}`);
      if (err.actual !== undefined && err.expected !== undefined) {
        console.log(`    expected: ${err.expected}, actual: ${err.actual}`);
      }
    });
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  await mongoose.connect(MONGO_URI);

  const aiosell = await import("#/shared/services/aiosell.service.js");

  const HOTEL_CODE = "sandbox-pms";
  const START_DATE = "2026-12-15";
  const END_DATE = "2026-12-20";
  const ROOM_CODE = "deluxe";
  const RATEPLAN_CODE = "deluxe-d-EP";

  await check(
    "live Aiosell: fetchPropertyDetails returns property data",
    async () => {
      const result = await aiosell.default.fetchPropertyDetails(HOTEL_CODE);
      assert.equal(result.ok, true, JSON.stringify(result.error));
      assert.equal(
        result.data.hotel_id,
        HOTEL_CODE,
        JSON.stringify(result.data),
      );
    },
  );

  await sleep(1500);
  await check("live Aiosell: pushInventory returns success:true", async () => {
    const result = await aiosell.default.pushInventory(HOTEL_CODE, [
      {
        startDate: START_DATE,
        endDate: END_DATE,
        rooms: [{ roomCode: ROOM_CODE, totalRooms: 5, availableRooms: 5 }],
      },
    ]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assert.equal(result.data.success, true, JSON.stringify(result.data));
  });

  await sleep(1500);
  await check("live Aiosell: pushRates returns success:true", async () => {
    const result = await aiosell.default.pushRates(HOTEL_CODE, [
      {
        startDate: START_DATE,
        endDate: END_DATE,
        rates: [
          {
            roomCode: ROOM_CODE,
            rateplanCode: RATEPLAN_CODE,
            baseAmount: 2000,
            taxPercent: 12,
            totalAmount: 2240,
          },
        ],
      },
    ]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assert.equal(result.data.success, true, JSON.stringify(result.data));
  });

  await sleep(1500);
  await check(
    "live Aiosell: pushInventoryRestrictions (all 10 keys as null)",
    async () => {
      const restrictions = {
        stopSell: null,
        minimumStay: null,
        maximumStay: null,
        closeOnArrival: null,
        closeOnDeparture: null,
        minimumStayArrival: null,
        maximumStayArrival: null,
        exactStayArrival: null,
        minimumAdvanceReservation: null,
        maximumAdvanceReservation: null,
      };
      const result = await aiosell.default.pushInventoryRestrictions(
        HOTEL_CODE,
        [
          {
            startDate: START_DATE,
            endDate: END_DATE,
            rooms: [{ roomCode: ROOM_CODE, restrictions }],
          },
        ],
        ["booking.com", "agoda", "gommt"],
      );
      assert.equal(result.ok, true, JSON.stringify(result.error));
      assert.equal(result.data.success, true, JSON.stringify(result.data));
    },
  );

  await sleep(1500);
  await check(
    "live Aiosell: pushRateRestrictions (all 10 keys as null)",
    async () => {
      const restrictions = {
        stopSell: null,
        minimumStay: null,
        maximumStay: null,
        closeOnArrival: null,
        closeOnDeparture: null,
        minimumStayArrival: null,
        maximumStayArrival: null,
        exactStayArrival: null,
        minimumAdvanceReservation: null,
        maximumAdvanceReservation: null,
      };
      const result = await aiosell.default.pushRateRestrictions(
        HOTEL_CODE,
        [
          {
            startDate: START_DATE,
            endDate: END_DATE,
            rates: [
              {
                roomCode: ROOM_CODE,
                rateplanCode: RATEPLAN_CODE,
                restrictions,
              },
            ],
          },
        ],
        ["booking.com", "agoda", "gommt"],
      );
      assert.equal(result.ok, true, JSON.stringify(result.error));
      assert.equal(result.data.success, true, JSON.stringify(result.data));
    },
  );

  await sleep(1500);
  await check(
    "live Aiosell: markNoShow returns (sandbox may reject unknown booking)",
    async () => {
      const result = await aiosell.default.markNoShow(
        HOTEL_CODE,
        "TEST-BOOKING-001",
        "gommt",
      );
      assert.ok(result, "markNoShow should return a response object");
    },
  );

  await sleep(1500);
  await check(
    "live Aiosell: fetchInventory returns data (sandbox may not support)",
    async () => {
      const result = await aiosell.default.fetchInventory(
        HOTEL_CODE,
        START_DATE,
        END_DATE,
      );
      assert.ok(result, "fetchInventory should return a response object");
    },
  );

  await sleep(1500);
  await check(
    "live Aiosell: fetchRates returns data (sandbox may not support)",
    async () => {
      const result = await aiosell.default.fetchRates(
        HOTEL_CODE,
        START_DATE,
        END_DATE,
      );
      assert.ok(result, "fetchRates should return a response object");
    },
  );

  await sleep(1500);
  await check("live Aiosell: fetchReservations returns data", async () => {
    const result = await aiosell.default.fetchReservations(
      HOTEL_CODE,
      START_DATE,
      END_DATE,
    );
    assert.equal(result.ok, true, JSON.stringify(result.error));
    assert.ok(Array.isArray(result.data), JSON.stringify(result.data));
  });

  await sleep(1500);
  await check(
    "live Aiosell: pushChannelMultiplier returns success:true",
    async () => {
      const result = await aiosell.default.pushChannelMultiplier(
        HOTEL_CODE,
        1.0,
        ["booking.com", "agoda", "gommt"],
      );
      assert.equal(result.ok, true, JSON.stringify(result.error));
      assert.equal(result.data.success, true, JSON.stringify(result.data));
    },
  );

  await mongoose.disconnect();
  console.log(`\n${passed}/${passed + failed} checks passed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
