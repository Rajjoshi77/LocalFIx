import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  createOrder,
  verifyPayment,
  mockPay,
  payCash,
  getBookingPayment,
  getMyPayments,
  getProviderPayments,
} from "../controllers/paymentController.js";
import { razorpayWebhook } from "../controllers/webhookController.js";

const router = Router();

// Server-to-server webhook — public (authenticates via HMAC signature)
router.post("/webhook", razorpayWebhook);

router.use(protect);

// Customer
router.post("/create-order/:bookingId", authorize("customer"), createOrder);
router.post("/verify", authorize("customer"), verifyPayment);
router.post("/mock-pay/:bookingId", authorize("customer"), mockPay);
router.post("/cash/:bookingId", authorize("customer"), payCash);
router.get("/booking/:bookingId", getBookingPayment);
router.get("/my", authorize("customer"), getMyPayments);

// Provider
router.get("/provider", authorize("provider"), getProviderPayments);

export default router;
