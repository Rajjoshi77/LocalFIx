import crypto from "crypto";
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";
import { finalizeSuccess } from "./paymentController.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";

/**
 * POST /api/payments/webhook
 *
 * Razorpay server-to-server notifications. This is the safety net that makes
 * the money flow bulletproof: if the customer's browser dies after paying but
 * before the success callback runs, this endpoint still records the payment.
 *
 * Configure at dashboard.razorpay.com → Settings → Webhooks:
 *   URL:    https://<your-api>/api/payments/webhook
 *   Secret: same value as RAZORPAY_WEBHOOK_SECRET env var
 *   Events: payment.captured, payment.failed, refund.processed
 */
export const razorpayWebhook = asyncHandler(async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    // Not configured — acknowledge so Razorpay stops retrying, nothing processed.
    return res.status(200).json({ received: true, warning: "webhook secret not configured" });
  }

  const signature = req.headers["x-razorpay-signature"];
  if (!signature) throw new ApiError(400, "Missing signature header");

  // req.rawBody is captured by the express.json verify hook in server.js
  const expected = crypto
    .createHmac("sha256", secret)
    .update(req.rawBody || "")
    .digest("hex");

  if (expected !== signature) {
    throw new ApiError(400, "Invalid webhook signature");
  }

  const event = req.body?.event;
  const payload = req.body?.payload;

  // ── payment.captured — the money is definitely ours ──
  if (event === "payment.captured") {
    const rzpPayment = payload?.payment?.entity;
    const orderId = rzpPayment?.order_id;
    if (!orderId) return res.json({ received: true, ignored: "no order_id" });

    const payment = await Payment.findOne({ razorpayOrderId: orderId });
    if (!payment) return res.json({ received: true, ignored: "unknown order" });

    // Atomic paid transition — idempotent across Razorpay's automatic retries
    // and any race with the browser-side /verify call
    const paid = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $ne: "paid" } },
      {
        status: "paid",
        razorpayPaymentId: rzpPayment.id,
        paidAt: new Date(rzpPayment.captured_at ? rzpPayment.captured_at * 1000 : Date.now()),
      },
      { new: true }
    );
    if (!paid) {
      return res.json({ received: true, alreadyProcessed: true });
    }

    const booking = await Booking.findById(paid.bookingId);
    if (booking) await finalizeSuccess(paid, booking);

    return res.json({ received: true, processed: "payment.captured" });
  }

  // ── payment.failed ──
  if (event === "payment.failed") {
    const rzpPayment = payload?.payment?.entity;
    if (rzpPayment?.order_id) {
      await Payment.findOneAndUpdate(
        { razorpayOrderId: rzpPayment.order_id, status: { $ne: "paid" } },
        { status: "failed" }
      );
    }
    return res.json({ received: true, processed: "payment.failed" });
  }

  // ── transfer.settled / transfer.processed — Route payout landed in provider's bank ──
  if (event === "transfer.settled" || event === "transfer.processed") {
    const transfer = payload?.transfer?.entity;
    if (transfer?._id && mongoose.models.Payment) {
      await Payment.updateOne(
        { razorpayTransferIds: transfer._id },
        { $addToSet: { settledTransfers: transfer._id } }
      );
    }
    return res.json({ received: true, processed: event });
  }

  // Unhandled event types are acknowledged silently
  res.json({ received: true });
});
