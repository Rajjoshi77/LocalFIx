import { Router } from "express";
import rateLimit from "express-rate-limit";
import { protect, authorize } from "../middleware/auth.js";

// Money endpoints get a tighter limit than the global one —
// nobody legitimately creates/verifies orders more than a handful of times.
const payLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many payment attempts. Please wait a few minutes." },
});
import {
  createOrder,
  verifyPayment,
  mockPay,
  payCash,
  getBookingPayment,
  getMyPayments,
  getProviderPayments,
  requestRefund,
  listRefunds,
  decideRefund,
  confirmCash,
  upiDirectPay,
  submitUpiUtr,
  upiQueue,
  decideUpi,
  getPayouts,
  settlePayout,
} from "../controllers/paymentController.js";
import { razorpayWebhook } from "../controllers/webhookController.js";

const router = Router();

// Server-to-server webhook — public (authenticates via HMAC signature)
router.post("/webhook", razorpayWebhook);

router.use(protect);

// Customer
router.post("/create-order/:bookingId", payLimiter, authorize("customer"), createOrder);
router.post("/verify", payLimiter, authorize("customer"), verifyPayment);
router.post("/mock-pay/:bookingId", payLimiter, authorize("customer"), mockPay);
router.post("/cash/:bookingId", payLimiter, authorize("customer"), payCash);
router.post("/booking/:bookingId/refund-request", payLimiter, authorize("customer"), requestRefund);
router.post("/upi-direct/:bookingId", payLimiter, authorize("customer"), upiDirectPay);
router.post("/upi-direct/:bookingId/utr", payLimiter, authorize("customer"), submitUpiUtr);

// Admin
router.get("/upi-queue", authorize("admin"), upiQueue);
router.get("/payouts", authorize("admin"), getPayouts);
router.post("/payouts/:providerId/settle", payLimiter, authorize("admin"), settlePayout);
router.post("/upi/:paymentId/decision", payLimiter, authorize("admin"), decideUpi);
router.get("/refunds", authorize("admin"), listRefunds);
router.post("/refunds/:paymentId/decision", payLimiter, authorize("admin"), decideRefund);
router.get("/booking/:bookingId", getBookingPayment);
router.get("/my", authorize("customer"), getMyPayments);

// Provider
router.post("/cash/:bookingId/confirm", payLimiter, authorize("provider"), confirmCash);
router.get("/provider", authorize("provider"), getProviderPayments);

export default router;
