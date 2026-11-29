import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Provider from "../models/Provider.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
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

  const token = signToken(user._id);
  res.cookie("token", token, cookieOptions);

  res.status(201).json({
    success: true,
    token,
    user,
  });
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

  // Re-issue the cookie so the session stays valid after the hash changes
  const token = signToken(user._id);
  res.cookie("token", token, cookieOptions);
  res.json({ success: true, message: "Password updated" });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  let providerProfile = null;
  if (req.user.role === "provider") {
    providerProfile = await Provider.findOne({ userId: req.user._id });
  }
  res.json({ success: true, user: req.user, providerProfile });
});
