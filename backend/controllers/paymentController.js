import crypto from "crypto";
import Razorpay from "razorpay";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import Provider from "../models/Provider.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";
import { sendEmail, templates } from "../utils/mailer.js";
import { debitWalletGuarded, creditWallet } from "../utils/wallet.js";
import Coupon from "../models/Coupon.js";

// Razorpay Route: when the provider has a linked account and Route is enabled,
// their share is transferred straight to their bank at capture time and the
// platform keeps the commission. Graceful fallback to platform-collect mode.
const routeEnabled = () => process.env.RAZORPAY_ROUTE_ENABLED === "1";

// Razorpay amounts are in paise
const toPaise = (rupees) => Math.round(Number(rupees) * 100);

const commissionPercent = () =>
  Math.min(30, Math.max(0, Number(process.env.PLATFORM_COMMISSION_PERCENT ?? 15)));

const split = (amount) => {
  const pct = commissionPercent();
  const commissionAmount = Math.round(amount * pct) / 100;
  return {
    commissionPercent: pct,
    commissionAmount,
    providerAmount: Math.round((amount - commissionAmount) * 100) / 100,
  };
};

const splitParts = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET;
export const isLiveMode = () => Boolean(splitParts);

let razorpayClient = null;
const client = () => {
  if (!razorpayClient) {
    razorpayClient = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayClient;
};

// Validate requested wallet usage for a booking (returns 0 when not requested)
const resolveWalletUse = async (req, total) => {
  const requested = Math.floor(Number(req.body?.useWallet) || 0);
  if (requested <= 0) return 0;
  const user = await mongoose.model("User").findById(req.user._id).select("walletCredits");
  const usable = Math.min(requested, user?.walletCredits || 0, total);
  return Math.max(0, usable);
};

// Resolve a coupon from the request body against an order amount.
// Returns { couponCode, discount } — safe to spread into a payment record.
const resolveCoupon = async (req, amount) => {
  const code = String(req.body?.couponCode || "").trim().toUpperCase();
  if (!code) return { couponCode: undefined, discount: 0 };
  const coupon = await Coupon.findOne({ code });
  const discount = coupon ? coupon.discountFor(amount) : 0;
  if (discount <= 0) return { couponCode: undefined, discount: 0 };
  return { couponCode: coupon.code, discount };
};

const consumeCoupon = async (payment) => {
  if (payment.couponCode) {
    await Coupon.updateOne({ code: payment.couponCode }, { $inc: { usedCount: 1 } });
  }
};

const loadBookingForCustomer = async (req) => {
  const booking = await Booking.findById(req.params.bookingId || req.body?.bookingId)
    .populate("customerId", "email name")
    .populate({ path: "providerId", select: "businessName userId" })
    .populate("categoryId", "name");
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.customerId._id) !== String(req.user._id)) {
    throw new ApiError(403, "Only the customer can manage this payment");
  }
  if (!["completed", "reviewed"].includes(booking.status)) {
    throw new ApiError(400, "Payment opens only after the job is completed");
  }
  return booking;
};

// POST /api/payments/create-order/:bookingId
export const createOrder = asyncHandler(async (req, res) => {
  const booking = await loadBookingForCustomer(req);

  const existing = await Payment.findOne({ bookingId: booking._id });
  if (existing?.status === "paid") {
    throw new ApiError(409, "This booking is already paid");
  }

  const amount = booking.finalBill?.amount || booking.estimatedPrice;
  const share = split(amount);
  const walletUse = await resolveWalletUse(req, amount);
  const payable = Math.round((amount - walletUse) * 100) / 100;

  if (!isLiveMode()) {
    // Sandbox mode: no keys configured — frontend will call /mock-pay
    return res.json({
      success: true,
      mode: "sandbox",
      paymentId: existing?._id || null,
      amount,
      walletUse,
      payable,
      commissionPercent: share.commissionPercent,
      message: "Sandbox mode — payment will be simulated",
    });
  }

  // Direct-to-provider transfer (Route) when configured
  let transfers;
  if (routeEnabled() && booking.providerId.razorpayAccountId) {
    transfers = [
      {
        account: booking.providerId.razorpayAccountId,
        amount: toPaise(share.providerAmount), // 85% to the provider's bank
        currency: "INR",
        notes: { bookingId: booking._id.toString() },
      },
    ];
    // on_hold=1 keeps funds until delivery confirmation; flip if you prefer instant
  }

  const order = await client().orders.create({
    amount: toPaise(payable),
    currency: "INR",
    receipt: `bk_${booking._id.toString().slice(-12)}`,
    notes: { bookingId: booking._id.toString() },
    ...(transfers ? { transfers } : {}),
  });

  const payment = await Payment.findOneAndUpdate(
    { bookingId: booking._id },
    {
      bookingId: booking._id,
      customerId: booking.customerId._id,
      providerId: booking.providerId._id,
      amount,
      walletUsed: walletUse,
      ...share,
      method: "razorpay",
      status: "created",
      razorpayOrderId: order.id,
      ...(transfers
        ? { routeTransfer: true, razorpayTransferIds: [] }
        : {}),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({
    success: true,
    mode: "live",
    orderId: order.id,
    amount: toPaise(payable),
    walletUse,
    currency: "INR",
    keyId: process.env.RAZORPAY_KEY_ID,
    paymentId: payment._id,
    booking: {
      _id: booking._id,
      providerName: booking.providerId.businessName,
      serviceName: booking.categoryId?.name,
    },
    customer: { name: req.user.name, email: req.user.email },
  });
});

// POST /api/payments/verify — Razorpay Checkout success callback
export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, "Missing Razorpay verification fields");
  }

  // Gate 1 — HMAC signature proves order|payment came from Razorpay
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expected !== razorpay_signature) {
    await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      { status: "failed" }
    );
    console.warn(
      `[PAYMENT] signature verification FAILED — order=${razorpay_order_id} ip=${req.ip}`
    );
    throw new ApiError(400, "Payment signature verification failed");
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) throw new ApiError(404, "Payment order not found");

  const booking = await Booking.findById(payment.bookingId);
  if (String(booking.customerId) !== String(req.user._id)) {
    throw new ApiError(403, "Only the customer can verify this payment");
  }

  // Gate 2 — confirm with Razorpay's API (source of truth): same order, same
  // amount, actually captured. Protects against crafted callbacks/tampering.
  try {
    const rzpPayment = await client().payments.fetch(razorpay_payment_id);
    if (rzpPayment.order_id !== razorpay_order_id) {
      throw new ApiError(400, "Payment does not belong to this order");
    }
    if (Number(rzpPayment.amount) !== toPaise(payment.amount - payment.walletUsed)) {
      console.warn(
        `[PAYMENT] amount mismatch — order=${razorpay_order_id} expected=${toPaise(payment.amount - payment.walletUsed)} got=${rzpPayment.amount}`
      );
      throw new ApiError(400, "Payment amount mismatch");
    }
    if (rzpPayment.status !== "captured" && rzpPayment.status !== "authorized") {
      throw new ApiError(400, `Payment not captured (status: ${rzpPayment.status})`);
    }
  } catch (err) {
    // Re-throw our own ApiErrors; transient network errors from Razorpay fall
    // through to signature-only verification (the webhook is the safety net).
    if (err?.statusCode) throw err;
    console.warn(`[PAYMENT] fetch verification unavailable: ${err.message}`);
  }

  if (payment.status === "paid") {
    return res.json({ success: true, alreadyPaid: true, payment });
  }

  // Deduct wallet credits now that the gateway payment succeeded
  if (payment.walletUsed > 0) {
    const newBalance = await debitWalletGuarded(req.user._id, payment.walletUsed, {
      source: "booking_payment",
      note: "Wallet credits used for booking payment",
      bookingId: booking._id,
    });
    if (newBalance === null) {
      // wallet was drained elsewhere — refuse; gateway refund would go here
      throw new ApiError(409, "Wallet balance changed during payment — please retry");
    }
  }

  // Atomic paid transition — concurrent verify/webhook calls can't double-finalize
  const paid = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: "paid" } },
    {
      status: "paid",
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      paidAt: new Date(),
    },
    { new: true }
  );
  if (!paid) {
    return res.json({ success: true, alreadyPaid: true, payment });
  }

  await finalizeSuccess(paid, booking);
  res.json({ success: true, payment: paid, message: "Payment successful ✓" });
});

// POST /api/payments/mock-pay/:bookingId — sandbox only
export const mockPay = asyncHandler(async (req, res) => {
  if (isLiveMode()) {
    throw new ApiError(400, "Sandbox payments are disabled while Razorpay keys are configured");
  }
  const booking = await loadBookingForCustomer(req);

  let payment = await Payment.findOne({ bookingId: booking._id });
  if (payment?.status === "paid") {
    return res.json({ success: true, alreadyPaid: true, payment });
  }

  const amount = booking.finalBill?.amount || booking.estimatedPrice;
  const share = split(amount);
  const walletUse = await resolveWalletUse(req, amount);
  if (!payment) {
    payment = await Payment.create({
      bookingId: booking._id,
      customerId: booking.customerId._id,
      providerId: booking.providerId._id,
      amount,
      walletUsed: walletUse,
      ...share,
      method: "mock",
    });
  } else {
    payment.walletUsed = walletUse;
  }
  if (walletUse > 0) {
    const newBalance = await debitWalletGuarded(req.user._id, walletUse, {
      source: "booking_payment",
      note: "Wallet credits used for booking payment",
      bookingId: booking._id,
    });
    if (newBalance === null) {
      throw new ApiError(409, "Wallet balance changed — please retry");
    }
  }

  payment.status = "paid";
  payment.razorpayPaymentId = `mock_${Date.now()}`;
  payment.paidAt = new Date();
  await payment.save();

  await finalizeSuccess(payment, booking);
  res.json({ success: true, payment, message: "Sandbox payment recorded ✓" });
});

// Shared post-payment side effects
export const finalizeSuccess = async (payment, booking) => {
  booking.paymentStatus = "online";
  await booking.save();

  const provider = await Provider.findById(payment.providerId).select("userId businessName");
  if (provider) {
    await Notification.create({
      userId: provider.userId,
      bookingId: booking._id,
      type: "booking_status",
      title: "Payment received",
      message: `₹${payment.providerAmount} credited for your job (after ${payment.commissionPercent}% platform fee).`,
      link: "/provider/bookings",
    });
  }

  // Receipt to the customer's real inbox
  const customer = await mongoose.model("User").findById(booking.customerId).select("email name");
  if (customer && !payment.receiptSent) {
    await sendEmail({
      to: customer.email,
      subject: `Payment receipt — ₹${payment.amount} to ${provider?.businessName}`,
      html: `
        <div style="font-family:Segoe UI,Roboto,sans-serif;background:#fafaf8;padding:24px">
          <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e4e4e7;border-radius:16px;padding:28px">
            <h2 style="margin:0 0 4px;color:#18181b">Payment receipt</h2>
            <p style="color:#71717a;font-size:13px;margin:0 0 16px">Payment ID: ${payment.razorpayPaymentId}</p>
            <table style="width:100%;font-size:14px;color:#3f3f46">
              <tr><td style="padding:6px 0">Service</td><td align="right"><b>${booking.categoryId?.name || "Service"}</b></td></tr>
              <tr><td style="padding:6px 0">Professional</td><td align="right">${provider?.businessName}</td></tr>
              <tr><td style="padding:6px 0">Date</td><td align="right">${new Date(payment.paidAt).toLocaleDateString()}</td></tr>
              <tr style="border-top:1px solid #f4f4f5"><td style="padding:10px 0 2px">Total paid</td>
              <td align="right" style="padding:10px 0 2px;font-size:22px;font-weight:700;color:#16a34a">₹${payment.amount}</td></tr>
            </table>
            <p style="color:#a1a1aa;font-size:12px;margin-top:16px">Paid via GlobalFix. Thank you!</p>
          </div>
        </div>`,
      text: `Payment receipt: ₹${payment.amount} paid to ${provider?.businessName}. Payment ID: ${payment.razorpayPaymentId}`,
    });
    payment.receiptSent = true;
    await payment.save();
  }
};

// POST /api/payments/cash/:bookingId — customer settles in cash with the provider
export const payCash = asyncHandler(async (req, res) => {
  const booking = await loadBookingForCustomer(req);
  const existing = await Payment.findOne({ bookingId: booking._id });
  if (existing?.status === "paid") {
    throw new ApiError(409, "This booking is already paid online");
  }

  const amount = booking.finalBill?.amount || booking.estimatedPrice;
  const share = split(amount);
  const couponData = await resolveCoupon(req, amount);
  const walletUse = await resolveWalletUse(req, amount - couponData.discount);
  const payment = await Payment.findOneAndUpdate(
    { bookingId: booking._id },
    {
      bookingId: booking._id,
      customerId: booking.customerId._id,
      providerId: booking.providerId._id,
      amount,
      walletUsed: walletUse,
      ...couponData,
      ...share,
      method: "cash",
      status: "created", // pending provider confirmation — customer can't self-confirm
      paidAt: null,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (walletUse > 0 && payment.walletDebitedForCash !== true) {
    // Wallet credits held, not spent — returned if the provider disputes
    const newBalance = await debitWalletGuarded(req.user._id, walletUse, {
      source: "booking_payment",
      note: "Wallet credits held towards cash booking (pending confirmation)",
      bookingId: booking._id,
    });
    if (newBalance === null) {
      throw new ApiError(409, "Wallet balance changed — please retry");
    }
    payment.walletDebitedForCash = true;
    await payment.save();
  }

  const provider = await Provider.findById(booking.providerId).select("userId");
  if (provider) {
    await Notification.create({
      userId: provider.userId,
      bookingId: booking._id,
      type: "booking_status",
      title: "Confirm cash received",
      message: `Customer says they paid ₹${amount} in cash. Please confirm or dispute it — your share: ₹${share.providerAmount}.`,
      link: "/provider/bookings",
    });
  }

  res.json({ success: true, payment, message: "Cash marked — waiting for the professional to confirm ✓" });
});

// POST /api/payments/cash/:bookingId/confirm — provider confirms/disputes cash,
// or directly marks cash received when the customer didn't mark it
export const confirmCash = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.bookingId);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only manage your own bookings");
  }
  if (!["completed", "reviewed"].includes(booking.status)) {
    throw new ApiError(400, "Cash is confirmed only after the job is completed");
  }

  const confirm = req.body?.confirm !== false; // default true
  let payment = await Payment.findOne({ bookingId: booking._id });

  if (payment?.status === "paid") {
    return res.json({ success: true, alreadyRecorded: true, payment });
  }

  if (!payment) {
    // Provider directly marks cash received (customer never marked it)
    if (!confirm) throw new ApiError(400, "Nothing to dispute");
    const amount = booking.finalBill?.amount || booking.estimatedPrice;
    const share = split(amount);
    payment = await Payment.create({
      bookingId: booking._id,
      customerId: booking.customerId,
      providerId: provider._id,
      amount,
      walletUsed: 0,
      ...share,
      method: "cash",
      status: "paid",
      paidAt: new Date(),
    });
    booking.paymentStatus = "cash";
    await booking.save();
    await Notification.create({
      userId: booking.customerId,
      bookingId: booking._id,
      type: "booking_status",
      title: "Cash payment recorded",
      message: `The professional marked ₹${amount} as received in cash.`,
      link: "/my-bookings",
    });
    return res.json({ success: true, message: "Cash received recorded ✓", payment });
  }

  if (payment.method !== "cash" || payment.status !== "created") {
    throw new ApiError(409, "This payment is not awaiting cash confirmation");
  }

  if (confirm) {
    payment.status = "paid";
    payment.paidAt = new Date();
    await payment.save();
    booking.paymentStatus = "cash";
    await booking.save();
    await consumeCoupon(payment);
    await Notification.create({
      userId: booking.customerId,
      bookingId: booking._id,
      type: "booking_status",
      title: "Cash payment confirmed ✓",
      message: `The professional confirmed receiving ₹${payment.amount} in cash.`,
      link: "/my-bookings",
    });
    return res.json({ success: true, message: "Cash received confirmed ✓", payment });
  }

  // Dispute — provider says cash was NOT received: void the claim, return held credits
  payment.status = "failed";
  await payment.save();
  if (payment.walletUsed > 0 && payment.walletDebitedForCash) {
    await creditWallet(payment.customerId, payment.walletUsed, {
      source: "refund",
      note: "Cash claim disputed — held wallet credits returned",
      bookingId: booking._id,
    });
    payment.walletDebitedForCash = false;
    payment.walletUsed = 0;
    await payment.save();
  }
  await Notification.create({
    userId: booking.customerId,
    bookingId: booking._id,
    type: "booking_status",
    title: "Cash payment disputed",
    message: `The professional did not receive the cash. If you did pay, please settle with them directly or pay online.`,
    link: "/my-bookings",
  });
  res.json({ success: true, message: "Cash claim disputed — booking stays unpaid", payment });
});

// GET /api/payments/booking/:bookingId — payment status for one booking
export const getBookingPayment = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId);
  if (!booking) throw new ApiError(404, "Booking not found");
  const isOwner = String(booking.customerId) === String(req.user._id);
  let isProviderOwner = false;
  if (req.user.role === "provider") {
    const provider = await Provider.findOne({ userId: req.user._id }).select("_id");
    isProviderOwner = provider && String(booking.providerId) === String(provider._id);
  }
  if (!isOwner && !isProviderOwner && req.user.role !== "admin") {
    throw new ApiError(403, "Not your booking");
  }

  const payment = await Payment.findOne({ bookingId: booking._id });
  res.json({
    success: true,
    payment: payment || null,
    liveMode: isLiveMode(),
    upiEnabled: upiDirectEnabled(),
    upi: upiConfig(),
    booking: { _id: booking._id, status: booking.status, amount: booking.finalBill?.amount || booking.estimatedPrice },
  });
});

// GET /api/payments/my — customer's payment history
export const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ customerId: req.user._id })
    .sort({ createdAt: -1 })
    .populate("bookingId", "serviceDate timeSlot address")
    .populate({ path: "providerId", select: "businessName" });
  res.json({ success: true, payments, liveMode: isLiveMode() });
});

// GET /api/payments/provider — provider's earnings breakdown
export const getProviderPayments = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const [agg, payments] = await Promise.all([
    Payment.aggregate([
      { $match: { providerId: provider._id, status: "paid" } },
      {
        $group: {
          _id: null,
          gross: { $sum: "$amount" },
          commission: { $sum: "$commissionAmount" },
          net: { $sum: "$providerAmount" },
          online: {
            $sum: { $cond: [{ $in: ["$method", ["razorpay", "mock"]] }, "$amount", 0] },
          },
          cash: {
            $sum: { $cond: [{ $eq: ["$method", "cash"] }, "$amount", 0] },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    Payment.find({ providerId: provider._id, status: "paid" })
      .sort({ paidAt: -1 })
      .limit(20)
      .populate("bookingId", "serviceDate timeSlot")
      .populate("customerId", "name"),
  ]);

  // Awaiting payment = completed/reviewed bookings with NO paid payment.
  // (Never derived from revenue − net: that mixes commission into the figure.)
  const earnedBookings = await Booking.find({
    providerId: provider._id,
    status: { $in: ["completed", "reviewed"] },
  }).select("finalBill estimatedPrice");
  const paidBookingIds = new Set(
    (await Payment.find({ providerId: provider._id, status: "paid" }).distinct("bookingId")).map(String)
  );
  const awaiting = { gross: 0, net: 0, count: 0 };
  for (const b of earnedBookings) {
    if (paidBookingIds.has(String(b._id))) continue;
    const amount = b.finalBill?.amount || b.estimatedPrice;
    awaiting.gross += amount;
    awaiting.net += split(amount).providerAmount;
    awaiting.count += 1;
  }

  res.json({
    success: true,
    summary: agg[0] || { gross: 0, commission: 0, net: 0, online: 0, cash: 0, count: 0 },
    awaiting,
    payments,
  });
});

// ── Refunds ────────────────────────────────────────────────────────────────
// Customer requests → admin approves/rejects → gateway refund to source
// (wallet portion returns as wallet credits). Commission follows the refund.

// POST /api/payments/booking/:bookingId/refund-request — customer
export const requestRefund = asyncHandler(async (req, res) => {
  const booking = await loadBookingForCustomer(req);
  const payment = await Payment.findOne({ bookingId: booking._id });
  if (!payment || payment.status !== "paid") {
    throw new ApiError(400, "Only paid bookings can be refunded");
  }
  if (payment.refund?.status && payment.refund.status !== "none") {
    throw new ApiError(409, `Refund already ${payment.refund.status}`);
  }

  const reason = String(req.body?.reason || "").trim().slice(0, 500);
  if (reason.length < 10) {
    throw new ApiError(400, "Please describe the reason (at least 10 characters)");
  }

  payment.refund = {
    status: "requested",
    reason,
    requestedAt: new Date(),
  };
  await payment.save();

  res.json({
    success: true,
    message: "Refund request submitted — our team will review it shortly",
    payment,
  });
});

// GET /api/payments/refunds — admin: all refund requests
export const listRefunds = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ "refund.status": { $ne: "none" } })
    .sort({ "refund.requestedAt": -1 })
    .limit(100)
    .populate("customerId", "name email")
    .populate("bookingId", "serviceDate address")
    .populate({ path: "providerId", select: "businessName" });
  res.json({ success: true, payments });
});

// POST /api/payments/refunds/:paymentId/decision — admin { approve, adminNote }
export const decideRefund = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.paymentId);
  if (!payment) throw new ApiError(404, "Payment not found");
  if (payment.refund?.status !== "requested") {
    throw new ApiError(409, "This refund is not pending");
  }

  const approve = Boolean(req.body?.approve);
  const adminNote = String(req.body?.adminNote || "").trim().slice(0, 500);

  if (!approve) {
    payment.refund.status = "rejected";
    payment.refund.adminNote = adminNote;
    payment.refund.processedAt = new Date();
    await payment.save();
    await notifyRefundDecision(payment, false);
    return res.json({ success: true, message: "Refund rejected", payment });
  }

  // Full refund: gateway portion back to source, wallet portion back as credits.
  // Commission is returned in full (provider net is clawed back off-platform —
  // in Route mode Razorpay reverses the transfer automatically).
  const gatewayAmount = Math.round((payment.amount - payment.walletUsed) * 100) / 100;

  if (payment.method === "razorpay" && payment.razorpayPaymentId) {
    const refund = await client().payments.refund(payment.razorpayPaymentId, {
      amount: toPaise(gatewayAmount),
      speed: "normal",
    });
    payment.refund.razorpayRefundId = refund.id;
  }

  let walletCreditedBack = 0;
  if (payment.walletUsed > 0) {
    await creditWallet(payment.customerId, payment.walletUsed, {
      source: "refund",
      note: "Wallet credits returned with refunded payment",
      bookingId: payment.bookingId,
    });
    walletCreditedBack = payment.walletUsed;
  }

  payment.refund.status = "processed";
  payment.refund.amount = gatewayAmount;
  payment.refund.walletCreditedBack = walletCreditedBack;
  payment.refund.adminNote = adminNote;
  payment.refund.processedAt = new Date();
  payment.status = "refunded";
  await payment.save();

  // Keep the booking's ledger honest
  const booking = await Booking.findById(payment.bookingId);
  if (booking) {
    booking.paymentStatus = "refunded";
    await booking.save();
  }

  await notifyRefundDecision(payment, true);
  res.json({ success: true, message: "Refund processed", payment });
});

const notifyRefundDecision = async (payment, approved) => {
  const customer = await mongoose
    .model("User")
    .findById(payment.customerId)
    .select("email name");
  if (!customer) return;

  const amountText =
    payment.method === "razorpay"
      ? `₹${payment.refund.amount} to your original payment method${payment.refund.walletCreditedBack ? ` + ₹${payment.refund.walletCreditedBack} wallet credits` : ""}`
      : `₹${payment.refund.walletCreditedBack || payment.amount} as wallet credits`;

  await Notification.create({
    userId: payment.customerId,
    bookingId: payment.bookingId,
    type: "booking_status",
    title: approved ? "Refund approved ✓" : "Refund request rejected",
    message: approved
      ? `Your refund of ${amountText} has been processed. It reflects in 3–5 working days.`
      : `Your refund request was rejected. ${payment.refund.adminNote || ""}`.trim(),
    link: "/my-bookings",
  });

  if (approved && customer.email) {
    await sendEmail({
      to: customer.email,
      subject: `Refund processed — ₹${payment.refund.amount || payment.amount}`,
      html: `<div style="font-family:Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px">
        <h2 style="color:#18181b">Refund processed ✓</h2>
        <p style="color:#52525b;font-size:14px">₹${payment.refund.amount || payment.amount} is on its way back to your original payment method (3–5 working days).${payment.refund.walletCreditedBack ? ` ₹${payment.refund.walletCreditedBack} was returned to your GlobalFix wallet.` : ""}</p>
        ${payment.refund.adminNote ? `<p style="color:#71717a;font-size:13px">Note from our team: ${payment.refund.adminNote}</p>` : ""}
      </div>`,
      text: `Refund of ₹${payment.refund.amount || payment.amount} processed.`,
    });
  }
};

// ── Direct UPI (owner's QR / UPI ID) ──────────────────────────────────────
// Bridge mode before/alongside Razorpay: customer pays the platform's UPI ID
// from any app, submits the UTR, admin confirms receipt. Zero gateway fees.
const upiConfig = () => ({
  upiId: process.env.PLATFORM_UPI_ID || "",
  payeeName: process.env.PLATFORM_UPI_NAME || "GlobalFix",
});
export const upiDirectEnabled = () => Boolean(process.env.PLATFORM_UPI_ID);

// POST /api/payments/upi-direct/:bookingId — get UPI payment details
export const upiDirectPay = asyncHandler(async (req, res) => {
  if (!upiDirectEnabled()) throw new ApiError(400, "Direct UPI is not configured");
  const booking = await loadBookingForCustomer(req);
  const existing = await Payment.findOne({ bookingId: booking._id });
  if (existing?.status === "paid") throw new ApiError(409, "This booking is already paid");

  const amount = booking.finalBill?.amount || booking.estimatedPrice;
  const share = split(amount);
  const couponData = await resolveCoupon(req, amount);
  const payment = await Payment.findOneAndUpdate(
    { bookingId: booking._id },
    {
      bookingId: booking._id,
      customerId: booking.customerId._id,
      providerId: booking.providerId._id,
      amount,
      walletUsed: 0,
      ...couponData,
      ...share,
      method: "upi_direct",
      status: "created",
      $set: { "upi.utr": "", "upi.submittedAt": null },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({
    success: true,
    paymentId: payment._id,
    amount: Math.round((amount - (payment.discount || 0)) * 100) / 100,
    upi: upiConfig(),
    bookingRef: `GF${booking._id.toString().slice(-8).toUpperCase()}`,
    providerName: booking.providerId.businessName,
  });
});

// POST /api/payments/upi-direct/:bookingId/utr — customer submits the reference
export const submitUpiUtr = asyncHandler(async (req, res) => {
  const booking = await loadBookingForCustomer(req);
  const payment = await Payment.findOne({ bookingId: booking._id });
  if (!payment || payment.method !== "upi_direct" || payment.status === "paid") {
    throw new ApiError(400, "Start the UPI payment first");
  }
  const utr = String(req.body?.utr || "").trim().replace(/\s+/g, "");
  if (!/^[A-Za-z0-9]{8,22}$/.test(utr)) {
    throw new ApiError(400, "Enter the UPI reference number (UTR) from your payment app");
  }
  payment.upi.utr = utr.toUpperCase();
  payment.upi.submittedAt = new Date();
  await payment.save();

  // Notify every admin there's a UTR to verify
  const admins = await mongoose.model("User").find({ role: "admin" }).select("_id");
  for (const a of admins) {
    await Notification.create({
      userId: a._id,
      bookingId: booking._id,
      type: "booking_status",
      title: "UPI payment to verify",
      message: `₹${payment.amount} UTR ${payment.upi.utr} from ${req.user.name} — verify it landed in your UPI account.`,
      link: "/admin?tab=UPI",
    });
  }

  res.json({ success: true, message: "Submitted — we'll confirm your payment shortly ✓" });
});

// GET /api/payments/upi-queue — admin
export const upiQueue = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ method: "upi_direct" })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("customerId", "name email")
    .populate("bookingId", "serviceDate address")
    .populate({ path: "providerId", select: "businessName" });
  res.json({ success: true, payments });
});

// POST /api/payments/upi/:paymentId/decision — admin { approve, adminNote }
export const decideUpi = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.paymentId);
  if (!payment) throw new ApiError(404, "Payment not found");
  if (payment.method !== "upi_direct") throw new ApiError(400, "Not a direct UPI payment");
  if (payment.status === "paid") return res.json({ success: true, alreadyRecorded: true });

  const approve = Boolean(req.body?.approve);
  const adminNote = String(req.body?.adminNote || "").trim().slice(0, 500);
  payment.upi.adminNote = adminNote;

  if (!approve) {
    payment.status = "failed";
    await payment.save();
    await Notification.create({
      userId: payment.customerId,
      bookingId: payment.bookingId,
      type: "booking_status",
      title: "UPI payment could not be verified",
      message: `We couldn't match UTR ${payment.upi.utr || ""} with any received payment. ${adminNote || "Please double-check the reference number and resubmit."}`.trim(),
      link: "/my-bookings",
    });
    return res.json({ success: true, message: "UPI payment rejected", payment });
  }

  payment.status = "paid";
  payment.paidAt = new Date();
  await payment.save();
  await consumeCoupon(payment);

  const booking = await Booking.findById(payment.bookingId);
  if (booking) {
    booking.paymentStatus = "online";
    await booking.save();
  }

  const provider = await Provider.findById(payment.providerId).select("userId businessName");
  if (provider) {
    await Notification.create({
      userId: provider.userId,
      bookingId: booking._id,
      type: "booking_status",
      title: "Payment received",
      message: `₹${payment.providerAmount} confirmed for your job (after ${payment.commissionPercent}% platform fee) — transferring with your next payout.`,
      link: "/provider/bookings",
    });
  }

  const customer = await mongoose.model("User").findById(payment.customerId).select("email name");
  if (customer?.email) {
    await sendEmail({
      to: customer.email,
      subject: `Payment confirmed — ₹${payment.amount} to ${provider?.businessName}`,
      html: `<div style="font-family:Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px">
        <h2 style="color:#18181b">Payment confirmed ✓</h2>
        <p style="color:#52525b;font-size:14px">We received ₹${payment.amount} for your ${booking?.categoryId ? "service" : "booking"} (UTR ${payment.upi.utr}). Thank you!</p>
      </div>`,
      text: `Payment of ₹${payment.amount} confirmed (UTR ${payment.upi.utr}).`,
    });
  }

  res.json({ success: true, message: "UPI payment confirmed ✓", payment });
});

// ── Provider payouts (admin) ───────────────────────────────────────────────
// In standard mode the platform collects all money and owes each provider
// their net share on every PAID online payment until manually transferred.

// GET /api/payments/payouts — admin: owed per provider
export const getPayouts = asyncHandler(async (req, res) => {
  const agg = await Payment.aggregate([
    { $match: { status: "paid", method: { $ne: "cash" }, payoutSettled: false } },
    {
      $group: {
        _id: "$providerId",
        owed: { $sum: "$providerAmount" },
        gross: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    { $sort: { owed: -1 } },
  ]);
  // Aggregation output loses schema refs — resolve providers manually
  const provDocs = await Provider.find({ _id: { $in: agg.map((a) => a._id) } })
    .select("businessName serviceArea userId")
    .populate("userId", "name email");
  const provMap = new Map(provDocs.map((d) => [String(d._id), d]));

  const settledAgg = await Payment.aggregate([
    { $match: { status: "paid", method: { $ne: "cash" }, payoutSettled: true } },
    { $group: { _id: null, total: { $sum: "$providerAmount" } } },
  ]);

  res.json({
    success: true,
    payouts: agg.map((a) => {
      const d = provMap.get(String(a._id));
      return {
        providerId: a._id,
        businessName: d?.businessName || "Unknown provider",
        contact: d?.userId ? `${d.userId.name} · ${d.userId.email}` : "",
        owed: a.owed,
        gross: a.gross,
        payments: a.count,
      };
    }),
    totalOwed: agg.reduce((s, a) => s + a.owed, 0),
    totalSettled: settledAgg[0]?.total || 0,
  });
});

// POST /api/payments/payouts/:providerId/settle — admin marks a provider paid
export const settlePayout = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.providerId).select("userId businessName");
  if (!provider) throw new ApiError(404, "Provider not found");

  const note = String(req.body?.note || "").trim().slice(0, 300);
  const res2 = await Payment.updateMany(
    { providerId: provider._id, status: "paid", method: { $ne: "cash" }, payoutSettled: false },
    { payoutSettled: true, payoutAt: new Date(), payoutNote: note || "Manual transfer" }
  );
  if (res2.modifiedCount === 0) {
    throw new ApiError(409, "Nothing pending to settle for this provider");
  }

  const totals = await Payment.aggregate([
    { $match: { providerId: provider._id, status: "paid", method: { $ne: "cash" }, payoutSettled: true } },
    { $group: { _id: null, total: { $sum: "$providerAmount" } } },
  ]);

  await Notification.create({
    userId: provider.userId,
    type: "booking_status",
    title: "Payout transferred",
    message: `Your payouts have been transferred${note ? ` (ref: ${note})` : ""}. Lifetime received: ₹${totals[0]?.total || 0}.`,
  });

  res.json({
    success: true,
    message: `Marked ₹payout settled for ${provider.businessName} (${res2.modifiedCount} payment${res2.modifiedCount > 1 ? "s" : ""})`,
    settled: res2.modifiedCount,
  });
});
