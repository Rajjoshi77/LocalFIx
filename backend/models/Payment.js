import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true, // one payment per booking
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
      index: true,
    },
    // Amounts in rupees
    amount: { type: Number, required: true, min: 1 },
    walletUsed: { type: Number, default: 0, min: 0 }, // part covered by referral credits
    commissionAmount: { type: Number, required: true, min: 0 }, // platform keeps
    providerAmount: { type: Number, required: true, min: 0 }, // partner earns
    commissionPercent: { type: Number, required: true },

    method: {
      type: String,
      enum: ["razorpay", "cash", "mock", "upi_direct"],
      required: true,
    },
    status: {
      type: String,
      enum: ["created", "paid", "failed", "refunded"],
      default: "created",
      index: true,
    },

    // Razorpay identifiers (null for cash/mock)
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },
    // Razorpay Route: provider paid directly to their linked bank account
    routeTransfer: { type: Boolean, default: false },
    razorpayTransferIds: { type: [String], default: [] },
    settledTransfers: { type: [String], default: [] },

    paidAt: { type: Date },
    receiptSent: { type: Boolean, default: false },

    // Refund lifecycle (customer request → admin decision → gateway refund)
    refund: {
      status: {
        type: String,
        enum: ["none", "requested", "rejected", "processed"],
        default: "none",
        index: true,
      },
      reason: { type: String, maxlength: 500 },
      requestedAt: { type: Date },
      amount: { type: Number, min: 0 }, // gateway portion actually refunded
      walletCreditedBack: { type: Number, min: 0, default: 0 },
      razorpayRefundId: { type: String },
      adminNote: { type: String, maxlength: 500 },
      processedAt: { type: Date },
    },

    // Cash two-way confirmation (customer marks → provider confirms/disputes)
    walletDebitedForCash: { type: Boolean, default: false },

    // Coupon applied at payment time
    couponCode: { type: String, uppercase: true },
    discount: { type: Number, default: 0, min: 0 },

    // Manual provider payout tracking (standard mode: platform collects, pays providers)
    payoutSettled: { type: Boolean, default: false, index: true },
    payoutAt: { type: Date },
    payoutNote: { type: String, maxlength: 300 }, // e.g. UPI reference of the transfer

    // Direct UPI (platform owner's QR/UPI ID) — customer pays, admin confirms
    upi: {
      utr: { type: String, default: "" }, // 12-digit UPI reference number
      submittedAt: { type: Date },
      adminNote: { type: String, maxlength: 500 },
    },
  },
  { timestamps: true }
);

paymentSchema.index({ customerId: 1, createdAt: -1 });
paymentSchema.index({ providerId: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
