import User from "../models/User.js";
import WalletTransaction from "../models/WalletTransaction.js";
import { asyncHandler } from "../utils/helpers.js";

// GET /api/wallet — balance + last 30 transactions
export const getWallet = asyncHandler(async (req, res) => {
  const [user, transactions] = await Promise.all([
    User.findById(req.user._id).select("walletCredits referralCode referredBy name"),
    WalletTransaction.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate("counterpartyId", "name"),
  ]);

  const totalEarned = transactions
    .filter((t) => t.type === "credit" && t.source === "referral_signup")
    .reduce((s, t) => s + t.amount, 0);

  res.json({
    success: true,
    balance: user.walletCredits || 0,
    referralCode: user.referralCode,
    referralEarned: totalEarned,
    transactions,
  });
});

// GET /api/wallet/referrals — friends referred + total earned
export const getMyReferrals = asyncHandler(async (req, res) => {
  const friends = await WalletTransaction.find({
    userId: req.user._id,
    source: "referral_signup",
    type: "credit",
  })
    .sort({ createdAt: -1 })
    .populate("counterpartyId", "name createdAt");

  const joined = await User.countDocuments({ referredBy: req.user._id });

  res.json({
    success: true,
    code: req.user.referralCode,
    totalEarned: friends.reduce((s, t) => s + t.amount, 0),
    friends: friends.map((t) => ({
      name: t.counterpartyId?.name || "New user",
      joinedAt: t.createdAt,
      credit: t.amount,
    })),
    joined,
  });
});
