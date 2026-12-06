import mongoose from "mongoose";

const walletTransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["credit", "debit"],
      required: true,
    },
    amount: { type: Number, required: true, min: 1 },
    balanceAfter: { type: Number, required: true },
    source: {
      type: String,
      enum: ["referral_signup", "booking_payment", "admin_adjustment"],
      required: true,
    },
    note: { type: String, maxlength: 200 },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
    counterpartyId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

walletTransactionSchema.index({ userId: 1, createdAt: -1 });

const WalletTransaction = mongoose.model("WalletTransaction", walletTransactionSchema);
export default WalletTransaction;
