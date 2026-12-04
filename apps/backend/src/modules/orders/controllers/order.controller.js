import Order from "../models/Order.js";
import FoodItem from "#/modules/food-items/models/FoodItem.js";
import Room from "#/modules/rooms/models/Room.js";
import Booking from "#/modules/bookings/models/Booking.js";
import { ACTIVE_STAY_STATUSES } from "#/modules/bookings/constants.js";
import User from "#/modules/users/models/User.js";
import {
  createHotelPaymentOrder,
  getPublicPaymentConfig,
  verifyHotelOrderPayment,
} from "#/modules/billing/services/paymentGateway.service.js";
import { orderDTO, staffOrderDTO } from "../dto/order.dto.js";
import { emitToHotel, emitToGuest } from "#/shared/services/socket.service.js";
import { SOCKET_EVENTS } from "#/config/socket-events.js";
import logger from "#/utils/logger.js";
import Table from "#/modules/tables/models/Table.js";
import Bill from "#/modules/billing/models/Bill.js";
import Coupon from "#/modules/billing/models/Coupon.js";

// Normalize a kitchen-facing status value (spaces / display casing) into the
// canonical Order enum stored on the model.
function normalizeStatus(value) {
  if (!value) return value;
  const map = {
    "out for serving": "READY_TO_SERVE",
    "READY TO SERVE": "READY_TO_SERVE",
    served: "SERVED",
    Served: "SERVED",
    new: "NEW",
    confirmed: "CONFIRMED",
    preparing: "PREPARING",
    ready: "READY",
    rejected: "REJECTED",
    cancelled: "CANCELLED",
  };
  return map[value] || value;
}

// Compute a human readable "age" string from createdAt (e.g. "5 min").
function formatAge(createdAt) {
  if (!createdAt) return "";
  const diffMs = Date.now() - new Date(createdAt).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr`;
  return `${Math.floor(hours / 24)}d`;
}

const SOURCE_LABELS = {
  GUEST_APP: "Guest App",
  TABLE_QR: "Table QR",
  KITCHEN_MANUAL: "Kitchen Manual",
  PHONE: "Phone",
};

const TYPE_LABELS = {
  ROOM_SERVICE: "Room Service",
  DINE_IN: "Dine-in",
  TAKEAWAY: "Takeaway",
  DELIVERY: "Delivery",
};

function buildOrderedFrom(order, room, table) {
  const source =
    SOURCE_LABELS[order.source] || TYPE_LABELS[order.orderType] || "Counter";
  const location = table
    ? `Table ${table.tableNumber}`
    : room
      ? `Room ${room.roomNumber}`
      : order.orderType === "TAKEAWAY" || order.orderType === "DELIVERY"
        ? "Counter"
        : "Counter";
  return `${source} · ${location}`;
}

// Kitchen-friendly payload: denormalized roomNumber, computed age, status kept
// in the display form the kitchen UI uses ("READY TO SERVE").
export function kitchenOrderDTO(order, room, table, foodImages = new Map()) {
  const statusDisplay =
    order.status === "READY_TO_SERVE" ? "READY TO SERVE" : order.status;

  return {
    _id: order._id,
    id: order._id,
    orderType: order.orderType || "ROOM_SERVICE",
    roomNumber: room ? room.roomNumber : null,
    tableNumber: table ? table.tableNumber : null,
    // Single display label the UI can render directly without branching logic
    locationLabel: table
      ? `Table ${table.tableNumber}`
      : room
        ? `Room ${room.roomNumber}`
        : "Unknown",
    source: order.source || "GUEST_APP",
    orderedFrom: buildOrderedFrom(order, room, table),
    age: formatAge(order.createdAt),
    status: statusDisplay,
    statusReason: order.statusReason || null,
    statusChangedAt: order.statusChangedAt || null,
    rejectedAt: order.rejectedAt || null,
    cancelledAt: order.cancelledAt || null,
    servedAt: order.servedAt || null,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    totalAmount: order.totalAmount,
    items: (order.items || []).map((item) => ({
      _id: item._id || item.foodItemId,
      foodItemId: item.foodItemId,
      recipeId: item.recipeId || null,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      image: foodImages.get(item.foodItemId?.toString())?.image || "",
      images: foodImages.get(item.foodItemId?.toString())?.images || [],
      addons: item.addons || [],
      specialInstructions: item.specialInstructions || null,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

// Adds food-item thumbnails to the kitchen DTO. Kept separate so the sync DTO
// builder stays pure and every caller can await a single lookup.
export async function enrichKitchenOrderDTO(order, room, table) {
  const ids = [
    ...new Set(
      (order.items || [])
        .map((item) => item.foodItemId?.toString())
        .filter(Boolean),
    ),
  ];
  const foods = ids.length
    ? await FoodItem.find({ _id: { $in: ids } }).select("image images")
    : [];
  const foodImages = new Map(foods.map((food) => [food._id.toString(), food]));
  return kitchenOrderDTO(order, room, table, foodImages);
}

// Enrich an order with its room number and guest name for staff consumers, then
// broadcast it to the hotel's live room so all desk dashboards stay in sync.
// The guest's own channel receives the base DTO so the dashboard updates live.
async function publishOrder(
  hotelId,
  order,
  event = SOCKET_EVENTS.ORDER_CREATED,
) {
  const [room, guest] = await Promise.all([
    Room.findById(order.roomId).select("roomNumber"),
    User.findById(order.guestId).select("name"),
  ]);

  const data = staffOrderDTO(order, room, guest);

  emitToHotel(hotelId, event, data);
  emitToGuest(order.guestId, event, orderDTO(order));

  return data;
}

// Call this right after an Order is successfully created (both table and room-service paths)
async function createLinkedBill(order, { tableId = null, roomId = null } = {}) {
  try {
    let guestName = "";
    if (order.guestId) {
      const guestUser = await User.findById(order.guestId).select("name");
      guestName = guestUser?.name || "";
    }
    await Bill.create({
      billNo: `INV-${Date.now().toString().slice(-8)}`,
      hotelId: order.hotelId,
      billType: tableId ? "dine-in" : "room-charge",
      tableId,
      roomId,
      guestName,
      linkedOrderIds: [order._id],
      items: order.items.map((i) => ({
        foodItemId: i.foodItemId,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
      subtotal: order.totalAmount,
      totalAmount: order.totalAmount,
      status: "saved",
      paymentStatus: order.paymentStatus === "PAID" ? "paid" : "unpaid",
    });
  } catch (err) {
    logger.error(err, "Failed to auto-create linked bill for order");
  }
}

export const getGuestPaymentConfig = async (req, res) => {
  try {
    const config = await getPublicPaymentConfig(req.user.hotelId);
    return res.status(200).json({ success: true, data: config });
  } catch (error) {
    logger.error(error, "Get guest payment config error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to load payment config" });
  }
};

export const getTableOrderPaymentConfig = async (req, res) => {
  try {
    const hotelId = req.params.hotelId || req.session?.hotelId;
    if (!hotelId || !/^[0-9a-fA-F]{24}$/.test(String(hotelId))) {
      return res
        .status(400)
        .json({ success: false, message: "Valid hotelId missing" });
    }
    const config = await getPublicPaymentConfig(hotelId);
    return res.status(200).json({ success: true, data: config });
  } catch (error) {
    logger.error(error, "Get table order payment config error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to load payment config" });
  }
};

export const createOrder = async (req, res) => {
  try {
    if (req.user.role === "GUEST") {
      if (!req.currentBooking || req.currentBooking.status !== "checked-in") {
        return res.status(403).json({
          success: false,
          message:
            "In-room food ordering is only available after completing check-in for an active stay",
        });
      }
    }

    const { items, paymentMethod } = req.validated.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "items are required" });
    }

    const foodItems = await FoodItem.find({
      _id: { $in: items.map((i) => i.foodItemId) },
    });

    let totalAmount = 0;
    const orderItems = items.map((reqItem) => {
      const foodItem = foodItems.find(
        (f) => f._id.toString() === reqItem.foodItemId,
      );
      if (!foodItem)
        throw new Error(`Food item not found: ${reqItem.foodItemId}`);

      const quantity = reqItem.quantity || 1;
      totalAmount += foodItem.price * quantity;

      return {
        foodItemId: foodItem._id,
        recipeId: reqItem.recipeId || null,
        name: foodItem.name,
        price: foodItem.price,
        quantity,
      };
    });

    // COD orders: create directly, no online gateway involved.
    if (paymentMethod !== "ONLINE") {
      const order = await Order.create({
        guestId: req.user._id,
        hotelId: req.user.hotelId,
        roomId: req.currentBooking?.roomId ?? null,
        items: orderItems,
        totalAmount,
        paymentMethod: "COD",
        paymentGateway: "NONE",
        paymentStatus: "PENDING",
        status: "NEW",
      });

      await createLinkedBill(order, {
        roomId: req.currentBooking?.roomId ?? null,
      });

      await publishOrder(req.user.hotelId, order);

      return res.status(201).json({
        success: true,
        message: "Order created successfully",
        data: orderDTO(order),
      });
    }

    // ONLINE orders: create order in DB first, then initialize per-hotel gateway (Cashfree or Razorpay)
    const order = await Order.create({
      guestId: req.user._id,
      hotelId: req.user.hotelId,
      roomId: req.currentBooking?.roomId ?? null,
      items: orderItems,
      totalAmount,
      paymentMethod: "ONLINE",
      paymentStatus: "PENDING",
      status: "NEW",
    });

    let paymentPayload;
    try {
      paymentPayload = await createHotelPaymentOrder({
        hotelId: req.user.hotelId,
        orderId: order._id,
        amount: totalAmount,
        currency: "INR",
        receipt: `order_rcpt_${order._id}`,
        notifyUrl: `${process.env.PUBLIC_API_URL || "http://localhost:5001"}/api/v1/orders/webhook?hotelId=${req.user.hotelId}`,
        customerDetails: {
          customerId: req.user._id,
          customerName: req.user.name,
          customerEmail: req.user.email,
          customerPhone: req.user.phone,
        },
      });
    } catch (error) {
      await Order.deleteOne({ _id: order._id });
      if (error.code === "ONLINE_PAYMENT_NOT_CONFIGURED") {
        return res.status(400).json({
          success: false,
          code: error.code,
          message: error.message,
        });
      }
      throw error;
    }

    order.paymentGateway = paymentPayload.gateway;
    order.gatewayOrderId = paymentPayload.gatewayOrderId;
    order.paymentSessionId = paymentPayload.paymentSessionId || null;
    await order.save();

    await createLinkedBill(order, {
      roomId: req.currentBooking?.roomId ?? null,
    });

    await publishOrder(req.user.hotelId, order);

    return res.status(201).json({
      success: true,
      message: "Payment order created — complete payment to confirm",
      data: {
        ...orderDTO(order),
        payment: paymentPayload,
      },
    });
  } catch (error) {
    logger.error(error, "Create order error");
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create order",
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const {
      orderId,
      gateway,
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
    } = req.validated.body;

    const order = await Order.findOne({ _id: orderId, guestId: req.user._id });
    if (!order || order.gatewayOrderId !== gatewayOrderId) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const result = await verifyHotelOrderPayment({
      hotelId: req.user.hotelId,
      gateway,
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
    });

    if (!result.verified) {
      // Gateway status may still be propagating. Keep the order payable rather
      // than incorrectly marking a successful payment as failed.
      order.paymentStatus = "PENDING";
      await order.save();
      return res.status(400).json({
        success: false,
        code: "PAYMENT_PENDING",
        message: result.reason || "Payment is still processing",
      });
    }

    order.paymentStatus = "PAID";
    order.status = "CONFIRMED";
    order.gatewayPaymentId = result.gatewayPaymentId;
    await order.save();

    await Bill.updateOne(
      { linkedOrderIds: order._id },
      { $set: { paymentStatus: "paid", status: "paid" } },
    );

    await publishOrder(req.user.hotelId, order, SOCKET_EVENTS.ORDER_UPDATED);

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      data: orderDTO(order),
    });
  } catch (error) {
    logger.error(error, "Verify payment error");
    return res
      .status(500)
      .json({ success: false, message: "Payment verification failed" });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ guestId: req.user._id }).sort({
      createdAt: -1,
    });
    return res.status(200).json({ success: true, data: orders.map(orderDTO) });
  } catch (error) {
    logger.error(error, "Get my orders error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch orders" });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const order = await Order.findOne({
      _id: id,
      guestId: req.user._id,
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    return res.status(200).json({ success: true, data: orderDTO(order) });
  } catch (error) {
    logger.error(error, "Get order error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch order" });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const order = await Order.findByIdAndDelete(id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.status(200).json({
      message: "Order deleted successfully",
      id,
    });
  } catch (error) {
    console.error("Error deleting order:", error);

    res.status(500).json({
      message: "Failed to delete order",
    });
  }
};

export const createTableOrder = async (req, res) => {
  try {
    const body = req.validated?.body || req.body || {};
    const {
      items,
      orderType,
      couponCode,
      notes,
      paymentMode,
      idempotencyKey: bodyIdempotencyKey,
      tableId: bodyTableId,
    } = body;

    const session = req.session;
    const hotelId = session ? session.hotelId : body.hotelId;
    const tableId =
      session && session.type === "QR_GUEST"
        ? session.tableId
        : bodyTableId || session?.tableId;

    if (!hotelId || !tableId || !items?.length) {
      return res.status(400).json({
        success: false,
        message: "hotelId, tableId and items are required",
      });
    }

    // Idempotency check: prevent duplicate order submissions from retries or double taps
    const idempotencyKey =
      req.headers["x-idempotency-key"] || bodyIdempotencyKey || null;

    if (idempotencyKey) {
      const existingOrder = await Order.findOne({
        idempotencyKey,
        hotelId,
        tableId,
      });

      if (existingOrder) {
        return res.status(200).json({
          success: true,
          message: "Order already processed (idempotent response)",
          data: orderDTO(existingOrder),
        });
      }
    }

    // Validate quantities and item presence
    for (const item of items) {
      if (
        !item.foodItemId ||
        typeof item.quantity !== "number" ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Each item must have a valid foodItemId and quantity between 1 and 100",
        });
      }
    }

    // Strictly verify food items belong to the authorized hotel and are available
    const foodItemIds = items.map((i) => i.foodItemId);
    const foodItems = await FoodItem.find({
      _id: { $in: foodItemIds },
      hotelId,
    });

    if (foodItems.length !== foodItemIds.length) {
      return res.status(400).json({
        success: false,
        message:
          "One or more food items do not belong to this hotel or do not exist",
      });
    }

    const unavailableItem = foodItems.find((f) => f.isAvailable === false);
    if (unavailableItem) {
      return res.status(400).json({
        success: false,
        message: `"${unavailableItem.name}" is currently sold out or unavailable`,
      });
    }

    let subtotal = 0;
    const orderItems = items.map((reqItem) => {
      const foodItem = foodItems.find(
        (f) => f._id.toString() === reqItem.foodItemId,
      );

      const addonsTotal = (reqItem.addons || []).reduce(
        (sum, a) => sum + (a.price || 0),
        0,
      );
      const quantity = Math.floor(reqItem.quantity || 1);
      subtotal += (foodItem.price + addonsTotal) * quantity;

      return {
        foodItemId: foodItem._id,
        name: foodItem.name,
        price: foodItem.price,
        quantity,
        addons: reqItem.addons || [],
        specialInstructions: reqItem.specialInstructions || null,
      };
    });

    let discount = 0;
    if (couponCode) {
      const coupon = await Coupon.findOne({
        hotelId,
        code: couponCode.toUpperCase(),
        status: true,
      });
      if (
        coupon &&
        subtotal >= (coupon.minOrder || 0) &&
        (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit)
      ) {
        discount =
          coupon.discountType === "percentage"
            ? subtotal * (coupon.value / 100)
            : coupon.value;
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const gst = subtotal * 0.05;
    const totalAmount = subtotal - discount + gst;

    const order = await Order.create({
      hotelId,
      tableId,
      sessionId: session?._id || null,
      idempotencyKey,
      roomId: null,
      guestId: null,
      items: orderItems,
      totalAmount,
      discount,
      gst,
      couponCode: couponCode || null,
      notes,
      orderType: orderType || "DINE_IN",
      paymentMethod: paymentMode === "PAY_NOW" ? "ONLINE" : "COD",
      paymentGateway: "NONE",
      paymentStatus: "PENDING",
      status: "NEW",
    });

    let paymentPayload = null;
    if (paymentMode === "PAY_NOW") {
      try {
        paymentPayload = await createHotelPaymentOrder({
          hotelId,
          orderId: order._id,
          amount: totalAmount,
          currency: "INR",
          receipt: `table_order_${order._id}`,
          notifyUrl: `${process.env.PUBLIC_API_URL || "http://localhost:5001"}/api/v1/orders/webhook?hotelId=${hotelId}`,
          customerDetails: {
            customerId: session?._id || `guest_${order._id}`,
            customerName: "Dining Guest",
          },
        });
        order.paymentGateway = paymentPayload.gateway;
        order.gatewayOrderId = paymentPayload.gatewayOrderId;
        order.paymentSessionId = paymentPayload.paymentSessionId || null;
        await order.save();
      } catch (error) {
        await Order.deleteOne({ _id: order._id });
        if (error.code === "ONLINE_PAYMENT_NOT_CONFIGURED") {
          return res.status(400).json({
            success: false,
            code: error.code,
            message: error.message,
          });
        }
        throw error;
      }
    }

    emitToHotel(hotelId, SOCKET_EVENTS.ORDER_UPDATED, orderDTO(order));

    await createLinkedBill(order, { tableId });

    return res.status(201).json({
      success: true,
      message: paymentPayload
        ? "Payment order created — complete payment to confirm"
        : "Order placed successfully",
      data: {
        ...orderDTO(order),
        ...(paymentPayload ? { payment: paymentPayload } : {}),
      },
    });
  } catch (error) {
    logger.error(error, "Create table order error");
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create order",
    });
  }
};

export const markPaymentFailed = async (req, res) => {
  try {
    const { orderId } = req.validated?.body || req.body || {};
    const order = await Order.findById(orderId);
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

    // Verify caller session has ownership of this order if session is present
    if (req.session) {
      if (order.hotelId.toString() !== req.session.hotelId.toString()) {
        return res
          .status(403)
          .json({ success: false, message: "Unauthorized access to order" });
      }
      if (req.session.type === "QR_GUEST" && req.session.tableId) {
        if (
          !order.tableId ||
          order.tableId.toString() !== req.session.tableId.toString()
        ) {
          return res
            .status(403)
            .json({ success: false, message: "Unauthorized access to order" });
        }
      }
    }

    // Never downgrade an already-paid order. Only record a failure while the
    // payment is genuinely outstanding, and keep the order status as NEW so it
    // remains eligible for retry or Cash on Delivery settlement.
    if (order.paymentStatus === "PAID") {
      return res.status(409).json({
        success: false,
        message: "Payment has already been recorded for this order",
      });
    }
    order.paymentStatus = "FAILED";
    await order.save();

    emitToHotel(order.hotelId, SOCKET_EVENTS.ORDER_UPDATED, orderDTO(order));
    return res
      .status(200)
      .json({ success: true, message: "Payment status recorded as failed" });
  } catch (error) {
    logger.error(error, "Mark payment failed error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to update order" });
  }
};

/**
 * GET /orders/table-order
 * Retrieves all orders created during the caller's active dining session.
 */
export const getSessionOrders = async (req, res) => {
  try {
    const { session } = req;
    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session authentication required",
      });
    }

    const conditions = [{ sessionId: session._id }];

    if (session.tableId) {
      const sessionWindowStart =
        session.createdAt || new Date(Date.now() - 8 * 60 * 60 * 1000);
      conditions.push({
        tableId: session.tableId,
        createdAt: { $gte: sessionWindowStart },
      });
    }

    const query = {
      hotelId: session.hotelId,
      $or: conditions,
    };

    const orders = await Order.find(query).sort({ createdAt: -1 }).limit(30);

    return res.status(200).json({
      success: true,
      data: orders.map(orderDTO),
    });
  } catch (error) {
    logger.error(error, "Get session orders error");
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve session orders",
    });
  }
};

export const getPublicOrder = async (req, res) => {
  try {
    const id = req.validated?.params?.id || req.params?.id;
    const order = await Order.findById(id);
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

    // Enforce authorization via session if session is authenticated
    if (req.session) {
      if (order.hotelId.toString() !== req.session.hotelId.toString()) {
        return res
          .status(403)
          .json({ success: false, message: "Unauthorized access to order" });
      }
      if (req.session.type === "QR_GUEST" && req.session.tableId) {
        if (
          !order.tableId ||
          order.tableId.toString() !== req.session.tableId.toString()
        ) {
          return res
            .status(403)
            .json({ success: false, message: "Unauthorized access to order" });
        }
      }
    }

    return res.status(200).json({ success: true, data: orderDTO(order) });
  } catch (error) {
    logger.error(error, "Get public order error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch order" });
  }
};

export const verifyTableOrderPayment = async (req, res) => {
  try {
    const {
      orderId,
      gateway,
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
    } = req.validated.body;

    const order = await Order.findById(orderId);

    if (!order || order.gatewayOrderId !== gatewayOrderId) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    // Verify session authorization if present
    if (req.session) {
      if (order.hotelId.toString() !== req.session.hotelId.toString()) {
        return res
          .status(403)
          .json({ success: false, message: "Unauthorized access to order" });
      }
      if (req.session.type === "QR_GUEST" && req.session.tableId) {
        if (
          !order.tableId ||
          order.tableId.toString() !== req.session.tableId.toString()
        ) {
          return res
            .status(403)
            .json({ success: false, message: "Unauthorized access to order" });
        }
      }
    }

    const result = await verifyHotelOrderPayment({
      hotelId: order.hotelId,
      gateway,
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
    });

    if (!result.verified) {
      order.paymentStatus = "PENDING";
      await order.save();

      return res.status(400).json({
        success: false,
        code: "PAYMENT_PENDING",
        message: result.reason || "Payment is still processing",
      });
    }

    order.paymentStatus = "PAID";
    order.status = "CONFIRMED";
    order.gatewayPaymentId = result.gatewayPaymentId;
    await order.save();

    await Bill.updateOne(
      { linkedOrderIds: order._id },
      { $set: { paymentStatus: "paid", status: "paid" } },
    );

    emitToHotel(order.hotelId, SOCKET_EVENTS.ORDER_UPDATED, orderDTO(order));

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      data: orderDTO(order),
    });
  } catch (error) {
    logger.error(error, "Verify table order payment error");
    return res
      .status(500)
      .json({ success: false, message: "Payment verification failed" });
  }
};

// =====================================================
// STAFF-FACING (hotel-scoped) ENDPOINTS
// =====================================================

export const getHotelOrders = async (req, res) => {
  try {
    const {
      status,
      page = 1,
      limit = 20,
    } = req.validated?.query || req.query || {};
    const filter = { hotelId: req.user.hotelId };

    if (status) filter.status = status;

    const pageNum = Number(page) || 1;
    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const roomIds = [
      ...new Set(orders.map((o) => o.roomId && o.roomId.toString())),
    ].filter(Boolean);

    const guestIds = [
      ...new Set(orders.map((o) => o.guestId && o.guestId.toString())),
    ].filter(Boolean);

    const [rooms, guests] = await Promise.all([
      roomIds.length
        ? Room.find({ _id: { $in: roomIds } }).select("roomNumber")
        : [],
      guestIds.length
        ? User.find({ _id: { $in: guestIds } }).select("name")
        : [],
    ]);

    const roomMap = new Map(rooms.map((r) => [r._id.toString(), r]));
    const guestMap = new Map(guests.map((g) => [g._id.toString(), g]));

    const data = orders.map((order) =>
      staffOrderDTO(
        order,
        roomMap.get(order.roomId?.toString()),
        guestMap.get(order.guestId?.toString()),
      ),
    );

    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Get hotel orders error");
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch orders" });
  }
};

// Receptionist-created order. COD only — no Razorpay checkout for desk staff.
// Resolves the guest from the room's active stay so hotel/guest isolation is
// preserved without the frontend ever sending a guestId.
export const createDeskOrder = async (req, res) => {
  try {
    const { roomId, items } = req.validated.body;

    if (!roomId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "roomId and a non-empty items array are required",
      });
    }

    const booking = await Booking.findOne({
      roomId,
      hotelId: req.user.hotelId,
      status: { $in: ACTIVE_STAY_STATUSES },
    }).sort({ createdAt: -1 });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "No active stay found for this room",
      });
    }

    const foodItems = await FoodItem.find({
      _id: { $in: items.map((i) => i.foodItemId) },
      hotelId: req.user.hotelId,
    });

    let totalAmount = 0;
    const orderItems = items.map((reqItem) => {
      const foodItem = foodItems.find(
        (f) => f._id.toString() === reqItem.foodItemId,
      );

      if (!foodItem) {
        throw new Error(`Food item not found: ${reqItem.foodItemId}`);
      }

      const quantity = reqItem.quantity || 1;
      totalAmount += foodItem.price * quantity;

      return {
        foodItemId: foodItem._id,
        recipeId: reqItem.recipeId || null,
        name: foodItem.name,
        price: foodItem.price,
        quantity,
      };
    });

    const order = await Order.create({
      guestId: booking.guestId,
      hotelId: req.user.hotelId,
      roomId: booking.roomId,
      items: orderItems,
      totalAmount,
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      status: "NEW",
    });

    const data = await publishOrder(req.user.hotelId, order);

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Create desk order error");
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create order",
    });
  }
};

export const updateHotelOrderStatus = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const { status } = req.validated.body;

    const normalized = normalizeStatus(status);

    const order = await Order.findOneAndUpdate(
      { _id: id, hotelId: req.user.hotelId },
      { status: normalized },
      { new: true },
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const data = await publishOrder(
      req.user.hotelId,
      order,
      SOCKET_EVENTS.ORDER_UPDATED,
    );

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      data,
    });
  } catch (error) {
    logger.error(error, "Update hotel order status error");
    return res.status(500).json({
      message: "Failed to update order status",
      error: error.message,
    });
  }
};

// =====================================================
// KITCHEN-FACING (public) ENDPOINTS
// =====================================================

// Manual order entered from the kitchen "+ New Order" form. The form only
// sends a food item name and a room-number label, so resolve both to real
// records where possible and return the same DTO as the other kitchen routes.
export const createKitchenOrder = async (req, res) => {
  try {
    const { guestName, locationLabel, foodItem, quantity, source } =
      req.validated.body;
    const food = await FoodItem.findOne({ name: foodItem }).sort({
      createdAt: -1,
    });

    if (!food) {
      return res.status(400).json({
        success: false,
        message: `Food item not found: ${foodItem}`,
      });
    }

    const qty = Number(quantity) || 1;
    const roomNumber = String(locationLabel)
      .replace(/^(room|table)\s*/i, "")
      .trim();
    const hotelId = req.user?.hotelId || food.hotelId;
    const room = await Room.findOne({ roomNumber, hotelId }).select(
      "roomNumber",
    );

    const order = await Order.create({
      hotelId,
      guestId: null,
      roomId: room?._id || null,
      items: [
        {
          foodItemId: food._id,
          name: food.name,
          price: food.price,
          quantity: qty,
        },
      ],
      totalAmount: food.price * qty,
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      status: "NEW",
      orderType: "ROOM_SERVICE",
      source: source || "KITCHEN_MANUAL",
      notes: guestName ? `Guest: ${guestName}` : null,
    });

    const data = await enrichKitchenOrderDTO(
      order,
      room || { roomNumber },
      null,
    );
    emitToHotel(hotelId, SOCKET_EVENTS.ORDER_CREATED, data);

    return res.status(201).json(data);
  } catch (error) {
    logger.error(error, "Create kitchen order error");

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create order",
    });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    // Kitchen queue is FIFO: the longest-waiting order comes first.
    const orders = await Order.find().sort({ createdAt: 1 });

    const roomIds = [
      ...new Set(orders.map((o) => o.roomId?.toString())),
    ].filter(Boolean);

    const tableIds = [
      ...new Set(orders.map((o) => o.tableId?.toString())),
    ].filter(Boolean);

    const rooms = roomIds.length
      ? await Room.find({ _id: { $in: roomIds } }).select("roomNumber")
      : [];

    const tables = tableIds.length
      ? await Table.find({ _id: { $in: tableIds } }).select("tableNumber")
      : [];

    const roomMap = new Map(rooms.map((r) => [r._id.toString(), r]));
    const tableMap = new Map(tables.map((t) => [t._id.toString(), t]));

    const data = await Promise.all(
      orders.map((order) =>
        enrichKitchenOrderDTO(
          order,
          roomMap.get(order.roomId?.toString()),
          tableMap.get(order.tableId?.toString()),
        ),
      ),
    );

    return res.status(200).json(data);
  } catch (error) {
    logger.error(error, "Get all orders error");
    return res.status(500).json({ message: "Failed to fetch orders" });
  }
};

// Paginated terminal orders (Completed / Rejected / Cancelled) for the kitchen
// history tabs. Kept separate from getAllOrders so the live board stays cheap.
export const getKitchenOrderHistory = async (req, res) => {
  try {
    const { status, page, limit } = req.validated.query;
    const filter = { status };
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ statusChangedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    const roomIds = [
      ...new Set(orders.map((o) => o.roomId?.toString())),
    ].filter(Boolean);
    const tableIds = [
      ...new Set(orders.map((o) => o.tableId?.toString())),
    ].filter(Boolean);

    const [rooms, tables] = await Promise.all([
      roomIds.length
        ? Room.find({ _id: { $in: roomIds } }).select("roomNumber")
        : [],
      tableIds.length
        ? Table.find({ _id: { $in: tableIds } }).select("tableNumber")
        : [],
    ]);

    const roomMap = new Map(rooms.map((r) => [r._id.toString(), r]));
    const tableMap = new Map(tables.map((t) => [t._id.toString(), t]));

    const data = await Promise.all(
      orders.map((order) =>
        enrichKitchenOrderDTO(
          order,
          roomMap.get(order.roomId?.toString()),
          tableMap.get(order.tableId?.toString()),
        ),
      ),
    );

    return res.status(200).json({
      success: true,
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (error) {
    logger.error(error, "Get kitchen order history error");
    return res.status(500).json({
      success: false,
      message: "Failed to fetch order history",
    });
  }
};

export const updateOrder = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const { guestId, roomId, items } = req.validated.body;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    order.guestId = guestId;
    order.roomId = roomId;
    order.items = items.map((item) => ({
      foodItemId: item.foodItemId,
      recipeId: item.recipeId || null,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    }));

    await order.save();

    return res.status(200).json(order);
  } catch (error) {
    console.error("Error updating order:", error);

    return res.status(500).json({
      message: "Failed to update order",
      error: error.message,
    });
  }
};

const ALLOWED_TRANSITIONS = {
  NEW: ["PREPARING", "REJECTED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "REJECTED", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["READY_TO_SERVE", "CANCELLED"],
  READY_TO_SERVE: ["SERVED", "CANCELLED"],
  SERVED: [],
  REJECTED: [],
  CANCELLED: [],
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.validated.params;
    const { status, reason } = req.validated.body;

    if (!status || !reason) {
      return res.status(400).json({
        success: false,
        message: "status and reason are required",
      });
    }

    const normalized = normalizeStatus(status);

    const existingOrder = await Order.findById(id);

    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const current = existingOrder.status;
    if (!ALLOWED_TRANSITIONS[current]?.includes(normalized)) {
      return res.status(409).json({
        success: false,
        message: `Cannot change order from ${current} to ${normalized}`,
      });
    }

    const now = new Date();
    const updateData = {
      status: normalized,
      statusReason: reason.trim(),
      statusChangedAt: now,
    };

    if (normalized === "PREPARING" && !existingOrder.acceptedAt) {
      updateData.acceptedAt = now;
    }
    if (normalized === "READY_TO_SERVE") {
      updateData.readyToServeAt = now;
    }
    if (normalized === "SERVED") {
      updateData.servedAt = now;
    }
    if (normalized === "REJECTED") {
      updateData.rejectedAt = now;
    }
    if (normalized === "CANCELLED") {
      updateData.cancelledAt = now;
    }

    const order = await Order.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: false,
    });

    let room = null;
    let table = null;

    if (order.roomId) {
      room = await Room.findById(order.roomId).select("roomNumber");
    }

    if (order.tableId) {
      table = await Table.findById(order.tableId).select("tableNumber");
    }

    const data = await enrichKitchenOrderDTO(order, room, table);

    emitToHotel(order.hotelId, SOCKET_EVENTS.ORDER_UPDATED, data);
    emitToGuest(order.guestId, SOCKET_EVENTS.ORDER_UPDATED, orderDTO(order));

    return res.status(200).json(data);
  } catch (error) {
    logger.error(error, "Update order status error");

    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
      error: error.message,
    });
  }
};
