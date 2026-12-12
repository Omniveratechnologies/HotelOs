import crypto from "node:crypto";
import { verifyCashfreeWebhookSignature } from "#/config/cashfree.js";
import { getHotelGatewayConfig } from "#/modules/billing/services/paymentGateway.service.js";
import BillingSettings from "#/modules/billing/models/BillingSettings.js";
import Order from "../models/Order.js";
import Bill from "#/modules/billing/models/Bill.js";
import { emitToHotel } from "#/shared/services/socket.service.js";
import { SOCKET_EVENTS } from "#/config/socket-events.js";
import logger from "#/utils/logger.js";

function verifyRazorpayWebhookSignature({ rawBody, signature, secret }) {
  if (!signature || !secret) return false;
  const bodyString = Buffer.isBuffer(rawBody)
    ? rawBody.toString("utf8")
    : typeof rawBody === "string"
      ? rawBody
      : JSON.stringify(rawBody || {});
  const expected = crypto
    .createHmac("sha256", secret)
    .update(bodyString)
    .digest("hex");
  const actualBuf = Buffer.from(String(signature));
  const expectedBuf = Buffer.from(expected);
  return (
    actualBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(actualBuf, expectedBuf)
  );
}

/**
 * Cashfree or Razorpay webhook for guest/table food orders.
 * Requires ?hotelId=... — signature is verified with that hotel's decrypted secret.
 */
export async function handleHotelPaymentWebhook(req, res, next) {
  try {
    const hotelId = req.query.hotelId || req.body?.hotelId;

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
      gateway === "CASHFREE" ? config?.secretKey : config?.keySecret;
    if (!secret) {
      return res.status(500).json({ message: "Gateway secret not configured" });
    }

    const isValid =
      gateway === "CASHFREE"
        ? verifyCashfreeWebhookSignature({
            rawBody: req.body,
            timestamp: req.headers["x-webhook-timestamp"],
            signature: req.headers["x-webhook-signature"],
            secretKey: secret,
          })
        : verifyRazorpayWebhookSignature({
            rawBody: req.body,
            signature: req.headers["x-razorpay-signature"],
            secret,
          });

    if (!isValid) {
      logger.warn(
        { hotelId, gateway },
        "Invalid hotel payment webhook signature",
      );
      return res.status(401).json({ message: "Invalid webhook signature" });
    }

    const payload = Buffer.isBuffer(req.body)
      ? JSON.parse(req.body.toString("utf8"))
      : req.body;

    let orderId = null;
    let isSuccess = false;
    let paymentId = null;

    if (gateway === "CASHFREE") {
      orderId = payload?.data?.order?.order_id;
      isSuccess = payload?.data?.payment?.payment_status === "SUCCESS";
      paymentId = payload?.data?.payment?.cf_payment_id;
    } else {
      const entity = payload?.payload?.payment?.entity;
      orderId = entity?.order_id || payload?.payload?.order?.entity?.id;
      isSuccess =
        payload?.event === "payment.captured" ||
        payload?.event === "order.paid" ||
        entity?.status === "captured";
      paymentId = entity?.id;
    }

    if (orderId && isSuccess) {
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
