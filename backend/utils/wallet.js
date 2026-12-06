import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";
import { ApiError } from "./helpers.js";

/**
 * Credit a user's wallet. Returns the new balance.
 */
export const creditWallet = async (userId, amount, { source, note, bookingId, counterpartyId } = {}) => {
  const user = await User.findById(userId).select("walletCredits");
  if (!user) throw new ApiError(404, "User not found");
  user.walletCredits = Math.round(((user.walletCredits || 0) + amount) * 100) / 100;
  await user.save();
  await WalletTransaction.create({
    userId,
    type: "credit",
    amount,
    balanceAfter: user.walletCredits,
    source,
    note,
    bookingId,
    counterpartyId,
  });
  return user.walletCredits;
};

/**
 * Debit a user's wallet. Throws if balance is insufficient.
 */
export const debitWallet = async (userId, amount, { source, note, bookingId } = {}) => {
  const user = await User.findById(userId).select("walletCredits");
  if (!user) throw new ApiError(404, "User not found");
  if ((user.walletCredits || 0) < amount) {
    throw new ApiError(400, "Insufficient wallet balance");
  }
  user.walletCredits = Math.round((user.walletCredits - amount) * 100) / 100;
  await user.save();
  await WalletTransaction.create({
    userId,
    type: "debit",
    amount,
    balanceAfter: user.walletCredits,
    source,
    note,
    bookingId,
  });
  return user.walletCredits;
};

/**
 * Atomically deduct wallet for a payment. Uses findOneAndUpdate with a
 * balance guard so concurrent payments can't overspend.
 */
export const debitWalletGuarded = async (userId, amount, { source, note, bookingId } = {}) => {
  const user = await User.findOneAndUpdate(
    { _id: userId, walletCredits: { $gte: amount } },
    { $inc: { walletCredits: -amount } },
    { new: true }
  );
  if (!user) return null;
  await WalletTransaction.create({
    userId,
    type: "debit",
    amount,
    balanceAfter: user.walletCredits,
    source,
    note,
    bookingId,
  });
  return user.walletCredits;
};
