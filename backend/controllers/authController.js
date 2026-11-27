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

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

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

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  let providerProfile = null;
  if (req.user.role === "provider") {
    providerProfile = await Provider.findOne({ userId: req.user._id });
  }
  res.json({ success: true, user: req.user, providerProfile });
});
