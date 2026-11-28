import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import mongoose from "mongoose";
import Order from "./models/Order.js";
import Room from "#/modules/rooms/models/Room.js";
import User from "#/modules/users/models/User.js";
import {
  getHotelOrders,
  getPublicOrder,
} from "./controllers/order.controller.js";
import { getHotelOrdersQuerySchema } from "./schemas.js";

function createMockResponse() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
}

describe("Orders Controller & Validation", () => {
  const hotelId = new mongoose.Types.ObjectId();
  const roomId = new mongoose.Types.ObjectId();
  const guestId = new mongoose.Types.ObjectId();
  const orderId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    Order.find = undefined;
    Order.findById = undefined;
    Room.find = undefined;
    User.find = undefined;
  });

  describe("getHotelOrdersQuerySchema", () => {
    it("coerces string page and limit to numbers with defaults", () => {
      const parsed = getHotelOrdersQuerySchema.parse({});
      assert.equal(parsed.page, 1);
      assert.equal(parsed.limit, 20);
      assert.equal(parsed.status, undefined);

      const withParams = getHotelOrdersQuerySchema.parse({
        status: "CONFIRMED",
        page: "2",
        limit: "50",
      });
      assert.equal(withParams.status, "CONFIRMED");
      assert.equal(withParams.page, 2);
      assert.equal(withParams.limit, 50);
    });

    it("rejects invalid status", () => {
      assert.throws(() => {
        getHotelOrdersQuerySchema.parse({ status: "INVALID_STATUS" });
      });
    });

    it("rejects limit greater than 100", () => {
      assert.throws(() => {
        getHotelOrdersQuerySchema.parse({ limit: 150 });
      });
    });
  });

  describe("getHotelOrders", () => {
    const mockOrder = {
      _id: orderId,
      hotelId,
      roomId,
      guestId,
      status: "CONFIRMED",
      items: [],
      totalAmount: 500,
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it("successfully fetches orders with req.validated.query", async () => {
      let capturedFilter = null;
      let capturedSkip = null;
      let capturedLimit = null;

      Order.find = (filter) => {
        capturedFilter = filter;
        return {
          sort: () => ({
            skip: (skip) => {
              capturedSkip = skip;
              return {
                limit: (limit) => {
                  capturedLimit = limit;
                  return Promise.resolve([mockOrder]);
                },
              };
            },
          }),
        };
      };

      Room.find = () => ({
        select: async () => [{ _id: roomId, roomNumber: "101" }],
      });
      User.find = () => ({
        select: async () => [{ _id: guestId, name: "John Doe" }],
      });

      const req = {
        user: { hotelId, role: "RECEPTIONIST" },
        validated: {
          query: { status: "CONFIRMED", page: 2, limit: 10 },
        },
      };
      const res = createMockResponse();

      await getHotelOrders(req, res);

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.length, 1);
      assert.equal(capturedFilter.hotelId.toString(), hotelId.toString());
      assert.equal(capturedFilter.status, "CONFIRMED");
      assert.equal(capturedSkip, 10);
      assert.equal(capturedLimit, 10);
    });

    it("gracefully falls back when req.validated is undefined (avoids 500 error)", async () => {
      let capturedFilter = null;
      let capturedSkip = null;
      let capturedLimit = null;

      Order.find = (filter) => {
        capturedFilter = filter;
        return {
          sort: () => ({
            skip: (skip) => {
              capturedSkip = skip;
              return {
                limit: (limit) => {
                  capturedLimit = limit;
                  return Promise.resolve([mockOrder]);
                },
              };
            },
          }),
        };
      };

      Room.find = () => ({
        select: async () => [{ _id: roomId, roomNumber: "101" }],
      });
      User.find = () => ({
        select: async () => [{ _id: guestId, name: "John Doe" }],
      });

      // No req.validated present
      const req = {
        user: { hotelId, role: "SUB_ADMIN" },
        query: {},
      };
      const res = createMockResponse();

      await getHotelOrders(req, res);

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.success, true);
      assert.equal(capturedFilter.hotelId.toString(), hotelId.toString());
      assert.equal(capturedFilter.status, undefined);
      assert.equal(capturedSkip, 0);
      assert.equal(capturedLimit, 20);
    });
  });

  describe("getPublicOrder", () => {
    it("handles order retrieval when id is in req.params or req.validated.params", async () => {
      const mockOrder = {
        _id: orderId,
        hotelId,
        status: "CONFIRMED",
        items: [],
      };

      Order.findById = async (id) => {
        if (id.toString() === orderId.toString()) return mockOrder;
        return null;
      };

      // Case 1: req.validated.params
      const req1 = {
        validated: { params: { id: orderId } },
      };
      const res1 = createMockResponse();
      await getPublicOrder(req1, res1);
      assert.equal(res1.statusCode, 200);

      // Case 2: fallback to req.params without req.validated
      const req2 = {
        params: { id: orderId },
      };
      const res2 = createMockResponse();
      await getPublicOrder(req2, res2);
      assert.equal(res2.statusCode, 200);
    });
  });
});
