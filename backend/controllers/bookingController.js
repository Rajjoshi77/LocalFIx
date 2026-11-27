import Booking from "../models/Booking.js";
import Provider from "../models/Provider.js";
import Notification from "../models/Notification.js";
import mongoose from "mongoose";
import { asyncHandler, ApiError } from "../utils/helpers.js";

const notify = (userId, bookingId, type, title, message) =>
  Notification.create({ userId, bookingId, type, title, message });

// Parse "HH:mm" to minutes since midnight
const toMin = (t) => {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
};

// Minutes since midnight -> "HH:mm"
const toLabel = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// Parse a "YYYY-MM-DD" string as UTC midnight (consistent with how Mongoose stores plain date strings)
const parseDay = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return new Date(`${date}T00:00:00Z`);
};

// Build the slot grid for a provider on a given day, marking already-booked slots
const buildSlots = (provider, day, bookedLabels = new Set()) => {
  const avail = provider.availability || {};
  if (!avail.isAvailable) return [];
  if (!(avail.days || []).includes(day.getUTCDay())) return [];

  const start = toMin(avail.startTime || "09:00");
  const end = toMin(avail.endTime || "18:00");
  const slotLen = Math.max(avail.slotMinutes || 60, 15);

  const slots = [];
  for (let t = start; t + slotLen <= end; t += slotLen) {
    const label = `${toLabel(t)}-${toLabel(t + slotLen)}`;
    slots.push({ label, available: !bookedLabels.has(label) });
  }
  return slots;
};

const getBookedLabels = async (providerId, day) => {
  const bookings = await Booking.find({
    providerId,
    serviceDate: { $gte: day, $lt: new Date(day.getTime() + 24 * 3600 * 1000) },
    status: { $nin: ["rejected", "cancelled"] },
  }).select("timeSlot");
  return new Set(bookings.map((b) => b.timeSlot));
};

// GET /api/providers/:id/slots?date=YYYY-MM-DD
export const getAvailableSlots = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id);
  if (!provider) throw new ApiError(404, "Provider not found");

  const day = parseDay(req.query.date || "");
  if (!day) throw new ApiError(400, "date must be in YYYY-MM-DD format");

  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  if (day < today) throw new ApiError(400, "Date cannot be in the past");

  const booked = await getBookedLabels(provider._id, day);
  res.json({ success: true, date: req.query.date, slots: buildSlots(provider, day, booked) });
});

// POST /api/bookings - customer creates a booking request
export const createBooking = asyncHandler(async (req, res) => {
  if (req.user.role !== "customer") {
    throw new ApiError(403, "Only customers can create bookings");
  }

  const { providerId, serviceDate, timeSlot, address, problemDescription, additionalInstructions } =
    req.body;

  if (!providerId || !serviceDate || !timeSlot || !address) {
    throw new ApiError(400, "Provider, date, time slot and address are required");
  }
  if (!mongoose.isValidObjectId(providerId)) throw new ApiError(400, "Invalid provider id");

  const provider = await Provider.findById(providerId).populate("userId", "_id name");
  if (!provider || !provider.isVerified) throw new ApiError(404, "Provider not found or not verified");

  const day = parseDay(serviceDate);
  if (!day) throw new ApiError(400, "serviceDate must be in YYYY-MM-DD format");

  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  if (day < today) throw new ApiError(400, "Booking date cannot be in the past");

  // Validate the requested slot against the provider's availability + existing bookings
  const booked = await getBookedLabels(provider._id, day);
  const allowed = buildSlots(provider, day, booked);
  if (allowed.length === 0) {
    throw new ApiError(400, "Provider is not accepting bookings on this date");
  }
  const slot = allowed.find((s) => s.label === timeSlot);
  if (!slot) {
    throw new ApiError(400, "Invalid time slot for this provider");
  }
  if (!slot.available) {
    throw new ApiError(409, "This time slot has already been booked. Please choose another.");
  }

  const booking = await Booking.create({
    customerId: req.user._id,
    providerId: provider._id,
    categoryId: provider.categories[0],
    serviceDate: day,
    timeSlot,
    address,
    problemDescription: problemDescription || "",
    additionalInstructions: additionalInstructions || "",
    estimatedPrice: provider.startingPrice,
    status: "pending",
    statusHistory: [{ status: "pending", by: req.user._id }],
  });

  await notify(
    provider.userId._id,
    booking._id,
    "booking_created",
    "New booking request",
    `${req.user.name} requested ${timeSlot} on ${serviceDate}.`
  );

  await booking.populate([
    { path: "providerId", select: "businessName startingPrice photo" },
    { path: "categoryId", select: "name" },
  ]);

  res.status(201).json({ success: true, booking });
});

// GET /api/bookings/my - customer's bookings
export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ customerId: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: "providerId", select: "businessName photo startingPrice" })
    .populate("categoryId", "name");

  // Provider user names
  const providerUserIds = bookings.map((b) => b.providerId?.userId).filter(Boolean);
  const users = await mongoose.model("User").find({ _id: { $in: providerUserIds } }).select("name");
  const userMap = new Map(users.map((u) => [String(u._id), u.name]));
  const result = bookings.map((b) => ({
    ...b.toJSON(),
    providerName: userMap.get(String(b.providerId?.userId)) || "",
  }));

  res.json({ success: true, bookings: result });
});

// GET /api/providers/me/bookings - provider's incoming requests
export const getProviderBookings = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const bookings = await Booking.find({ providerId: provider._id })
    .sort({ createdAt: -1 })
    .populate("customerId", "name")
    .populate("categoryId", "name");

  res.json({ success: true, bookings });
});

// PATCH /api/bookings/:id/status - provider updates status
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only manage bookings for your own profile");
  }

  const { status } = req.body;
  const allowedTransitions = {
    pending: ["accepted", "rejected"],
    accepted: ["in_progress"],
    in_progress: ["completed"],
  };

  if (!allowedTransitions[booking.status]?.includes(status)) {
    throw new ApiError(400, `Cannot move booking from '${booking.status}' to '${status}'`);
  }

  booking.status = status;
  booking.statusHistory.push({ status, by: req.user._id });
  await booking.save();

  const messages = {
    accepted: "Your booking has been accepted",
    rejected: "Your booking has been rejected",
    in_progress: "Your service is now in progress",
    completed: "Your service has been completed",
  };
  await notify(
    booking.customerId,
    booking._id,
    status === "accepted" || status === "rejected" ? `booking_${status}` : "booking_status",
    `Booking ${status}`,
    messages[status]
  );

  await booking.populate("customerId", "name");
  res.json({ success: true, booking });
});

// PATCH /api/bookings/:id/cancel - customer cancels own booking
export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");

  if (String(booking.customerId) !== String(req.user._id)) {
    throw new ApiError(403, "You can only cancel your own bookings");
  }
  if (!["pending", "accepted"].includes(booking.status)) {
    throw new ApiError(400, `A booking with status '${booking.status}' cannot be cancelled`);
  }

  booking.status = "cancelled";
  booking.statusHistory.push({ status: "cancelled", by: req.user._id });
  await booking.save();

  const provider = await Provider.findById(booking.providerId).populate("userId", "_id");
  if (provider?.userId) {
    await notify(
      provider.userId._id,
      booking._id,
      "booking_status",
      "Booking cancelled",
      "The customer has cancelled this booking."
    );
  }

  res.json({ success: true, booking });
});
