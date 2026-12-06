import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import ChatMessage from "../models/ChatMessage.js";
import Notification from "../models/Notification.js";
import Provider from "../models/Provider.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";

// Resolve the caller's relationship to this booking: "customer" | "provider" | null
const resolveRole = async (booking, user) => {
  if (String(booking.customerId) === String(user._id)) return "customer";
  if (user.role === "provider") {
    const provider = await Provider.findOne({ userId: user._id }).select("_id");
    if (provider && String(booking.providerId) === String(provider._id)) return "provider";
  }
  if (user.role === "admin") return "admin";
  return null;
};

// GET /api/chat/bookings/:id/messages
export const getMessages = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  const role = await resolveRole(booking, req.user);
  if (!role) throw new ApiError(403, "Not your booking");

  const messages = await ChatMessage.find({ bookingId: booking._id })
    .sort({ createdAt: 1 })
    .populate("senderId", "name");

  // mark the other side's messages as read for me
  if (role === "customer") {
    await ChatMessage.updateMany(
      { bookingId: booking._id, senderRole: "provider", readByCustomer: false },
      { readByCustomer: true }
    );
  } else if (role === "provider") {
    await ChatMessage.updateMany(
      { bookingId: booking._id, senderRole: "customer", readByProvider: false },
      { readByProvider: true }
    );
  }

  res.json({ success: true, messages, role });
});

// POST /api/chat/bookings/:id/messages
export const sendMessage = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  const role = await resolveRole(booking, req.user);
  if (role !== "customer" && role !== "provider") {
    throw new ApiError(403, "Only the customer and provider can chat");
  }
  if (["cancelled", "rejected"].includes(booking.status)) {
    throw new ApiError(400, "Chat is closed for this booking");
  }

  const text = String(req.body?.text || "").trim().slice(0, 1000);
  if (!text) throw new ApiError(400, "Message is required");

  const msg = await ChatMessage.create({
    bookingId: booking._id,
    senderId: req.user._id,
    senderRole: role,
    text,
  });
  await msg.populate("senderId", "name");

  // Notify the other party (only if they're not the sender)
  const recipientId = role === "customer" ? await getProviderUserId(booking.providerId) : booking.customerId;
  if (recipientId && String(recipientId) !== String(req.user._id)) {
    await Notification.create({
      userId: recipientId,
      bookingId: booking._id,
      type: "general",
      title: "New message",
      message: `${req.user.name}: ${text.slice(0, 80)}`,
      link: role === "customer" ? "/provider/bookings" : "/my-bookings",
    });
  }

  res.status(201).json({ success: true, message: msg });
});

const getProviderUserId = async (providerId) => {
  const provider = await Provider.findById(providerId).select("userId");
  return provider?.userId || null;
};
