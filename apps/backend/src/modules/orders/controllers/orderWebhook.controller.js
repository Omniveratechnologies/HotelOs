import { verifyCashfreeWebhookSignature } from "#/config/cashfree.js";
import { getHotelGatewayConfig } from "#/modules/billing/services/paymentGateway.service.js";
import BillingSettings from "#/modules/billing/models/BillingSettings.js";
import Order from "../models/Order.js";
import Bill from "#/modules/billing/models/Bill.js";
import { emitToHotel } from "#/shared/services/socket.service.js";
import { SOCKET_EVENTS } from "#/config/socket-events.js";
import logger from "#/utils/logger.js";

/**
 * Cashfree (or per-hotel gateway) webhook for guest/table food orders.
 * Requires ?hotelId=... — signature is verified with that hotel's secret.
 */
export async function handleHotelPaymentWebhook(req, res, next) {
  try {
    const hotelId = req.query.hotelId || req.body?.hotelId;
    const timestamp = req.headers["x-webhook-timestamp"];
    const signature = req.headers["x-webhook-signature"];

    if (!hotelId) {
      return res.status(400).json({ message: "hotelId is required" });
    }

    const settings = await BillingSettings.findOne({ hotelId }).lean();
    const gateway = settings?.paymentSettings?.gateway || "NONE";
    if (gateway === "NONE") {
      return res.status(400).json({ message: "Online payments are disabled" });
    }

    const config = await getHotelGatewayConfig(hotelId);
    const secret =
      gateway === "CASHFREE"
        ? config?.secretKey
        : settings?.paymentSettings?.razorpayKeySecretEncrypted;
    if (!secret) {
      return res.status(500).json({ message: "Gateway secret not configured" });
    }

    if (
      !verifyCashfreeWebhookSignature({
        rawBody: req.body,
        timestamp,
        signature,
        secretKey: secret,
      })
    ) {
      logger.warn({ hotelId }, "Invalid hotel payment webhook signature");
      return res.status(401).json({ message: "Invalid webhook signature" });
    }

    const payload = Buffer.isBuffer(req.body)
      ? JSON.parse(req.body.toString("utf8"))
      : req.body;
    const orderId = payload?.data?.order?.order_id;
    const status = payload?.data?.payment?.payment_status;
    const paymentId = payload?.data?.payment?.cf_payment_id;

    if (orderId && status === "SUCCESS") {
      const order = await Order.findOne({ hotelId, gatewayOrderId: orderId });
      if (order && order.paymentStatus !== "PAID") {
        order.paymentStatus = "PAID";
        order.status = "CONFIRMED";
        order.gatewayPaymentId = paymentId
          ? String(paymentId)
          : order.gatewayPaymentId;
        await order.save();
        await Bill.updateOne(
          { linkedOrderIds: order._id },
          { $set: { paymentStatus: "paid", status: "paid" } },
        );
        emitToHotel(hotelId, SOCKET_EVENTS.ORDER_UPDATED, order);
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
}
