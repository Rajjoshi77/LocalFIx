import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Provider from "../models/Provider.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";
import { sendEmail, templates } from "../utils/mailer.js";
import { creditWallet } from "../utils/wallet.js";

const REFERRAL_CREDIT = Number(process.env.REFERRAL_CREDIT || 100);
const makeReferralCode = async (name) => {
  const base = String(name || "user").replace(/[^a-zA-Z]/g, "").slice(0, 5).toUpperCase() || "LOCAL";
  for (let i = 0; i < 5; i++) {
    const code = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
    if (!(await User.findOne({ referralCode: code }))) return code;
  }
  return `${base}${Date.now().toString(36).toUpperCase().slice(-5)}`;
};

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  // Production runs the frontend on a different origin (Vercel) — cross-site
  // cookies require SameSite=None + Secure or browsers silently drop them.
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, area } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email and password are required");
  }
  if (role && !["customer", "provider"].includes(role)) {
    throw new ApiError(400, "Role must be either customer or provider");
  }
  if (password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters");
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  // Referral: find the referrer by code (optional, fails soft)
  let referrer = null;
  if (req.body?.referralCode) {
    referrer = await User.findOne({
      referralCode: String(req.body.referralCode).trim().toUpperCase(),
    });
  }

  const user = await User.create({
    name,
    email,
    password,
    phone: phone || "",
    role: role || "customer",
    address: { area: area || "" },
  });

  // If registering as a provider, create an empty provider profile in pending state
  if (user.role === "provider") {
    await Provider.create({
      userId: user._id,
      businessName: `${name}'s Services`,
      verificationStatus: "pending",
    });
  }

  // Referral credits: both sides get wallet credit + transaction record
  user.referralCode = await makeReferralCode(user.name);
  if (referrer && String(referrer._id) !== String(user._id)) {
    user.referredBy = referrer._id;
    await user.save();
    await creditWallet(user._id, REFERRAL_CREDIT, {
      source: "referral_signup",
      note: `Welcome credit — referred by ${referrer.name}`,
      counterpartyId: referrer._id,
    });
    await creditWallet(referrer._id, REFERRAL_CREDIT, {
      source: "referral_signup",
      note: `Referral bonus — ${user.name} joined with your code`,
      counterpartyId: user._id,
    });
    await sendEmail({
      to: referrer.email,
      subject: `₹${REFERRAL_CREDIT} referral credit added 🎉`,
      text: `${user.name} joined GlobalFix with your referral code. ₹${REFERRAL_CREDIT} was added to your wallet.`,
    });
  } else {
    await user.save();
  }

  const token = signToken(user._id);
  res.cookie("token", token, cookieOptions);

  // Welcome email + verification code (non-blocking)
  const code = user.issueOtp("emailOtp", 30);
  await user.save();
  sendEmail({ to: user.email, ...templates.welcome(user.name, code) });

  res.status(201).json({
    success: true,
    token,
    user,
  });
});

// POST /api/auth/verify-email — confirm the email OTP
export const verifyEmail = asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!/^\d{6}$/.test(String(code || ""))) {
    throw new ApiError(400, "Enter the 6-digit code from your email");
  }
  const user = await User.findById(req.user._id);
  if (user.emailVerified) return res.json({ success: true, message: "Email already verified" });
  if (!user.checkOtp("emailOtp", code)) {
    throw new ApiError(401, "Incorrect or expired code");
  }
  user.emailVerified = true;
  user.emailOtp = undefined;
  await user.save();
  res.json({ success: true, user, message: "Email verified ✓" });
});

// POST /api/auth/resend-verification — re-issue the email OTP
export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.emailVerified) {
    throw new ApiError(400, "Email is already verified");
  }
  const code = user.issueOtp("emailOtp", 30);
  await user.save();
  await sendEmail({ to: user.email, ...templates.verifyEmail(code) });
  res.json({ success: true, message: `Verification code sent to ${user.email}` });
});

// POST /api/auth/forgot-password — email a password-reset OTP
export const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || "").toLowerCase().trim();
  if (!email) throw new ApiError(400, "Email is required");

  const user = await User.findOne({ email });
  // Always answer OK — never reveal whether an account exists
  if (user && !user.isBlocked) {
    const code = user.issueOtp("passwordResetOtp", 15);
    await user.save();
    await sendEmail({ to: user.email, ...templates.forgotPassword(code) });
  }

  res.json({
    success: true,
    message: "If an account exists with this email, a reset code has been sent.",
  });
});

// POST /api/auth/reset-password — verify the emailed OTP and set a new password
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    throw new ApiError(400, "Email, code and new password are required");
  }
  if (String(newPassword).length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters");
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user) throw new ApiError(400, "Invalid reset request");
  if (!user.checkOtp("passwordResetOtp", code)) {
    throw new ApiError(401, "Incorrect or expired reset code");
  }

  user.password = newPassword;
  user.passwordResetOtp = undefined;
  await user.save();

  await sendEmail({ to: user.email, ...templates.passwordChanged() });
  res.json({ success: true, message: "Password reset. You can log in now." });
});

const cleanText = (v) => (typeof v === "string" ? v.replace(/[<>]/g, "").trim() : "");

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== "string" || typeof password !== "string") {
    throw new ApiError(401, "Invalid email or password");
  }
  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (user.isBlocked) {
    throw new ApiError(403, "This account has been blocked");
  }

  const token = signToken(user._id);
  res.cookie("token", token, cookieOptions);

  const userJson = user.toJSON();

  // Attach provider profile if the user is a provider
  let providerProfile = null;
  if (user.role === "provider") {
    providerProfile = await Provider.findOne({ userId: user._id });
  }

  res.json({ success: true, token, user: userJson, providerProfile });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token");
  res.json({ success: true, message: "Logged out" });
});

// PUT /api/auth/profile — update own account details (name/phone/area)
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, area } = req.body;

  const updates = {};
  if (name !== undefined) {
    const cleanName = cleanText(name);
    if (cleanName.length < 2 || cleanName.length > 60) {
      throw new ApiError(400, "Name must be 2–60 characters");
    }
    updates.name = cleanName;
  }
  if (phone !== undefined) {
    if (phone && !/^[\d+\-\s()]{6,15}$/.test(phone)) {
      throw new ApiError(400, "Phone number is not valid");
    }
    updates.phone = phone.trim();
  }
  if (area !== undefined) {
    const cleanArea = cleanText(area);
    if (cleanArea.length > 60) {
      throw new ApiError(400, "Area must be under 60 characters");
    }
    updates["address.area"] = cleanArea;
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "Nothing to update");
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });
  res.json({ success: true, user });
});

// PUT /api/auth/change-password — verify current, set new
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Current and new password are required");
  }
  if (newPassword.length < 8) {
    throw new ApiError(400, "New password must be at least 8 characters");
  }
  if (newPassword === currentPassword) {
    throw new ApiError(400, "New password must be different from the current one");
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, "Current password is incorrect");
  }

  user.password = newPassword;
  await user.save();

  sendEmail({ to: user.email, ...templates.passwordChanged() });

  // Re-issue the cookie so the session stays valid after the hash changes
  const token = signToken(user._id);
  res.cookie("token", token, cookieOptions);
  res.json({ success: true, message: "Password updated" });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  // Lazy backfill: accounts created before the referral system get a code on first visit
  if (!req.user.referralCode) {
    req.user.referralCode = await makeReferralCode(req.user.name);
    await req.user.save();
  }
  let providerProfile = null;
  if (req.user.role === "provider") {
    providerProfile = await Provider.findOne({ userId: req.user._id });
  }
  res.json({
    success: true,
    user: req.user,
    providerProfile,
    referral: {
      code: req.user.referralCode,
      credits: req.user.walletCredits || 0,
    },
  });
});
