import Booking from "../models/Booking.js";
import Provider from "../models/Provider.js";
import Notification from "../models/Notification.js";
import mongoose from "mongoose";
import { asyncHandler, ApiError } from "../utils/helpers.js";
import { geocodeAddress, haversineKm } from "../utils/geocode.js";
import { sendEmail, templates } from "../utils/mailer.js";
import { saveUpload } from "../utils/uploadStorage.js";

// Jobs finishing faster than this are flagged for audit
const MIN_JOB_MINUTES = 15;
const OTP_TTL_MINUTES = 30;

const genOtp = () => String(Math.floor(100000 + Math.random() * 900000));
const otpExpiry = () => new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

const ensureOtp = (booking, type) => {
  booking.otp = booking.otp || {};
  if (!booking.otp[type]?.code || (booking.otp[type].expiresAt && booking.otp[type].expiresAt < new Date())) {
    booking.otp[type] = { code: genOtp(), expiresAt: otpExpiry() };
  }
  return booking.otp[type];
};

const newOtp = (booking, type) => {
  booking.otp = booking.otp || {};
  booking.otp[type] = { code: genOtp(), expiresAt: otpExpiry() };
  return booking.otp[type];
};

// Strip OTP codes from bookings sent to providers (customers keep their own codes)
const stripOtp = (b) => {
  const obj = b.toJSON ? b.toJSON() : { ...b };
  delete obj.otp;
  return obj;
};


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

  // Best-effort geocode of the service address so arrival GPS can be verified later
  const target = await geocodeAddress(address);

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
    targetLocation: target
      ? { lat: target.lat, lng: target.lng, label: target.label }
      : undefined,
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
    ...b.toJSON(), // customer's own list: OTP codes included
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

  // Attach payment status so the provider sees what they've been paid
  const bookingIds = bookings.map((b) => b._id);
  const payments = await mongoose.model("Payment").find({ bookingId: { $in: bookingIds } }).lean();
  const paymentMap = new Map(payments.map((p) => [String(p.bookingId), p]));

  res.json({
    success: true,
    bookings: bookings.map((b) => {
      const obj = stripOtp(b); // no OTP codes for providers
      const pay = paymentMap.get(String(b._id));
      obj.payment =
        pay && pay.status === "paid"
          ? {
              status: "paid",
              method: pay.method,
              amount: pay.amount,
              providerAmount: pay.providerAmount,
              paidAt: pay.paidAt,
            }
          : pay && pay.status === "created" && pay.method === "cash"
            ? { status: "cash_pending", method: "cash", amount: pay.amount }
            : { status: "unpaid", amount: b.finalBill?.amount || b.estimatedPrice };
      return obj;
    }),
  });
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

  // Same-status no-op — makes stale UIs (double-tap, another device, slow poll)
  // idempotent instead of erroring with "Cannot move from 'accepted' to 'accepted'"
  if (booking.status === status) {
    return res.json({
      success: true,
      alreadyInStatus: true,
      booking,
      message: `Booking was already ${status}`,
    });
  }

  const allowedTransitions = {
    pending: ["accepted", "rejected"],
  };

  if (!allowedTransitions[booking.status]?.includes(status)) {
    if (booking.status === "accepted" && ["in_progress", "completed"].includes(status)) {
      throw new ApiError(400, "Jobs must be started with the customer's Start OTP (POST /bookings/:id/start)");
    }
    if (booking.status === "in_progress" && status === "completed") {
      throw new ApiError(400, "Jobs must be closed with the customer's End OTP (POST /bookings/:id/end)");
    }
    throw new ApiError(400, `Cannot move booking from '${booking.status}' to '${status}'`);
  }

  booking.status = status;
  booking.statusHistory.push({ status, by: req.user._id });

  // When accepted, generate the Start OTP the customer must share
  if (status === "accepted") newOtp(booking, "start");

  await booking.save();

  const messages = {
    accepted: "Your booking has been accepted",
    rejected: "Your booking has been rejected",
  };
  await notify(
    booking.customerId,
    booking._id,
    status === "accepted" || status === "rejected" ? `booking_${status}` : "booking_status",
    `Booking ${status}`,
    messages[status]
  );

  await booking.populate("customerId", "name");

  // Email the customer their Start OTP
  if (status === "accepted") {
    const customer = await mongoose.model("User").findById(booking.customerId).select("email");
    if (customer) {
      sendEmail({
        to: customer.email,
        ...templates.bookingAccepted(
          provider.businessName,
          booking.serviceDate.toISOString().slice(0, 10),
          booking.timeSlot,
          booking.otp.start.code
        ),
      });
    }
  }

  res.json({ success: true, booking: stripOtp(booking) });
});

// POST /api/bookings/:id/verify-arrival - provider confirms on-site arrival with GPS
export const verifyArrival = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only manage bookings for your own profile");
  }
  if (booking.status !== "accepted") {
    throw new ApiError(400, "Arrival can only be confirmed for accepted bookings");
  }

  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new ApiError(400, "Valid GPS coordinates are required");
  }

  booking.arrival = { arrivedAt: new Date(), coords: { lat, lng } };

  if (booking.targetLocation?.lat) {
    const d = haversineKm(lat, lng, booking.targetLocation.lat, booking.targetLocation.lng);
    booking.arrival.distanceKm = Math.round(d * 100) / 100;
    booking.arrival.verified = d <= 3; // within 3 km of the geocoded service address
  } else {
    // Address couldn't be geocoded — arrival recorded but not distance-verified
    booking.arrival.verified = true;
  }

  await booking.save();

  res.json({
    success: true,
    arrival: booking.arrival,
    message: booking.arrival.verified
      ? "Arrival confirmed at the service location"
      : "Arrival recorded — you are outside the verified service area",
  });
});

// POST /api/bookings/:id/selfie - provider uploads a live identity selfie
export const uploadSelfie = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only manage bookings for your own profile");
  }
  if (booking.status !== "accepted") {
    throw new ApiError(400, "Selfie can only be uploaded for accepted bookings");
  }
  if (!req.file) throw new ApiError(400, "Selfie photo is required");

  booking.identitySelfie = await saveUpload(req.file, "globalfix");
  await booking.save();

  res.json({ success: true, identitySelfie: booking.identitySelfie, message: "Identity verified" });
});

// POST /api/bookings/:id/photos - provider adds before/after job photos
export const addJobPhotos = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only manage bookings for your own profile");
  }
  if (booking.status !== "in_progress") {
    throw new ApiError(400, "Photos can be added while the job is in progress");
  }

  const type = req.body?.type === "after" ? "after" : "before";
  if (!req.files || req.files.length === 0) throw new ApiError(400, "At least one photo is required");
  const files = [];
  for (const f of req.files) files.push(await saveUpload(f, "globalfix"));

  booking.photos[type].push(...files);
  await booking.save();

  res.json({ success: true, photos: booking.photos, message: `${type} photo(s) added` });
});

// POST /api/bookings/:id/start - provider starts the job with the customer's Start OTP
export const startJobWithOtp = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only manage bookings for your own profile");
  }
  if (booking.status !== "accepted") {
    throw new ApiError(400, `Cannot start a ${booking.status} booking`);
  }
  if (!booking.arrival?.arrivedAt) {
    throw new ApiError(400, "Confirm your arrival at the customer's address first");
  }
  if (!booking.identitySelfie) {
    throw new ApiError(400, "Upload your identity selfie before starting the job");
  }

  const code = String(req.body?.code || "").trim();
  if (!/^\d{6}$/.test(code)) throw new ApiError(400, "Enter the 6-digit Start OTP");

  const otp = ensureOtp(booking, "start");
  if (otp.code !== code) throw new ApiError(401, "Incorrect Start OTP — ask the customer to re-share it");
  if (otp.expiresAt < new Date()) throw new ApiError(410, "Start OTP expired — ask the customer for a new one");

  booking.status = "in_progress";
  booking.statusHistory.push({ status: "in_progress", by: req.user._id });
  booking.timer = { ...(booking.timer || {}), startedAt: new Date(), flaggedFast: false };
  newOtp(booking, "end"); // End OTP for closing the job
  await booking.save();

  await notify(
    booking.customerId,
    booking._id,
    "booking_status",
    "Job started",
    "Work has begun. Share the End OTP only after the job is completed."
  );

  await booking.populate("customerId", "name");

  // Email the customer their End OTP
  const startCustomer = await mongoose.model("User").findById(booking.customerId).select("email");
  if (startCustomer) {
    sendEmail({
      to: startCustomer.email,
      ...templates.jobStarted(provider.businessName, booking.otp.end.code),
    });
  }

  res.json({ success: true, booking: stripOtp(booking), message: "Job started" });
});

// POST /api/bookings/:id/end - provider closes the job with the customer's End OTP
export const endJobWithOtp = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only manage bookings for your own profile");
  }
  if (booking.status !== "in_progress") {
    throw new ApiError(400, `Cannot close a ${booking.status} booking`);
  }
  if ((booking.photos?.after || []).length === 0) {
    throw new ApiError(400, "Upload at least one 'after' photo before closing the job");
  }

  const code = String(req.body?.code || "").trim();
  if (!/^\d{6}$/.test(code)) throw new ApiError(400, "Enter the 6-digit End OTP");

  const otp = ensureOtp(booking, "end");
  if (otp.code !== code) throw new ApiError(401, "Incorrect End OTP — ask the customer to re-share it");
  if (otp.expiresAt < new Date()) throw new ApiError(410, "End OTP expired — ask the customer for a new one");

  const rawAmount = Number(req.body?.finalAmount);
  const amount =
    Number.isFinite(rawAmount) && rawAmount > 0 ? Math.min(rawAmount, 100000) : booking.estimatedPrice;

  const durationMinutes = Math.max(1, Math.round((Date.now() - booking.timer.startedAt) / 60000));

  booking.status = "completed";
  booking.statusHistory.push({ status: "completed", by: req.user._id });
  booking.timer.completedAt = new Date();
  booking.timer.durationMinutes = durationMinutes;
  booking.timer.flaggedFast = durationMinutes < MIN_JOB_MINUTES;
  booking.finalBill = { amount, generatedAt: new Date() };
  await booking.save();

  await notify(
    booking.customerId,
    booking._id,
    "booking_status",
    "Job completed",
    `Service completed in ${durationMinutes} min. Bill: ₹${amount}. Rate your experience!`
  );

  // Invoice email
  const endCustomer = await mongoose.model("User").findById(booking.customerId).select("email");
  if (endCustomer) {
    sendEmail({
      to: endCustomer.email,
      ...templates.jobCompleted(provider.businessName, amount, durationMinutes),
    });
  }

  // Audit trail: flag unrealistically fast jobs for admin review
  if (booking.timer.flaggedFast) {
    const admins = await mongoose.model("User").find({ role: "admin" }).select("_id");
    await Promise.all(
      admins.map((a) =>
        notify(
          a._id,
          booking._id,
          "audit",
          "Fast-completion flag",
          `A job was completed in only ${durationMinutes} minutes — flagged for random audit.`
        )
      )
    );
  }

  await booking.populate("customerId", "name");
  res.json({
    success: true,
    booking: stripOtp(booking),
    message: `Job closed — ${durationMinutes} min, bill ₹${amount}${
      booking.timer.flaggedFast ? " (flagged for audit)" : ""
    }`,
  });
});

// GET /api/bookings/:id - booking detail (customer sees OTPs, provider sees progress)
export const getBookingDetails = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("customerId", "name")
    .populate({ path: "providerId", select: "businessName photo startingPrice" })
    .populate("categoryId", "name");
  if (!booking) throw new ApiError(404, "Booking not found");

  const isCustomer = String(booking.customerId._id) === String(req.user._id);
  const isProviderOwner =
    req.user.role === "provider" &&
    String((await Provider.findOne({ userId: req.user._id }).select("_id"))?._id) ===
      String(booking.providerId._id);
  const isAdmin = req.user.role === "admin";

  if (!isCustomer && !isProviderOwner && !isAdmin) {
    throw new ApiError(403, "You do not have access to this booking");
  }

  const obj = booking.toJSON();
  if (!isCustomer && !isAdmin) delete obj.otp; // OTP codes are customer-only
  res.json({ success: true, booking: obj });
});

// POST /api/bookings/:id/location - provider pings live GPS (while job is active)
export const updateLocation = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.providerId) !== String(provider._id)) {
    throw new ApiError(403, "You can only share location for your own bookings");
  }
  if (!["accepted", "in_progress"].includes(booking.status)) {
    throw new ApiError(400, "Live location can only be shared for active jobs");
  }

  const lat = Number(req.body?.lat);
  const lng = Number(req.body?.lng);
  if (Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new ApiError(400, "Valid GPS coordinates are required");
  }

  booking.track = { lat, lng, updatedAt: new Date() };
  await booking.save();

  let distanceKm = null;
  if (booking.targetLocation?.lat) {
    distanceKm = Math.round(haversineKm(lat, lng, booking.targetLocation.lat, booking.targetLocation.lng) * 100) / 100;
  }

  res.json({ success: true, distanceKm, message: "Location updated" });
});

// GET /api/bookings/:id/track - customer follows the provider's live position
export const getTracking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate({ path: "providerId", select: "businessName photo userId" });
  if (!booking) throw new ApiError(404, "Booking not found");

  const isCustomer = String(booking.customerId) === String(req.user._id);
  const isAdmin = req.user.role === "admin";
  if (!isCustomer && !isAdmin) {
    throw new ApiError(403, "Only the customer can track this booking");
  }

  const track = booking.track?.lat != null ? booking.track : null;
  const sharing =
    track &&
    ["accepted", "in_progress"].includes(booking.status) &&
    Date.now() - new Date(track.updatedAt).getTime() < 90 * 1000; // fresh within 90s

  let distanceKm = null;
  if (track && booking.targetLocation?.lat) {
    distanceKm =
      Math.round(
        haversineKm(track.lat, track.lng, booking.targetLocation.lat, booking.targetLocation.lng) * 100
      ) / 100;
  }

  res.json({
    success: true,
    tracking: {
      active: ["accepted", "in_progress"].includes(booking.status),
      sharing,
      provider: {
        lat: track?.lat,
        lng: track?.lng,
        updatedAt: track?.updatedAt,
      },
      destination: booking.targetLocation?.lat
        ? { lat: booking.targetLocation.lat, lng: booking.targetLocation.lng, label: booking.targetLocation.label }
        : null,
      distanceKm,
      providerName: booking.providerId.businessName,
      providerPhoto: booking.providerId.photo || null,
      status: booking.status,
    },
  });
});

// POST /api/bookings/:id/otp/regenerate - customer re-issues an expired Start/End OTP
export const regenerateOtp = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.customerId) !== String(req.user._id)) {
    throw new ApiError(403, "Only the customer can regenerate OTPs");
  }

  const type = req.body?.type === "end" ? "end" : "start";
  if (type === "start" && booking.status !== "accepted") {
    throw new ApiError(400, "Start OTP only applies to accepted bookings");
  }
  if (type === "end" && booking.status !== "in_progress") {
    throw new ApiError(400, "End OTP only applies to jobs in progress");
  }

  const otp = newOtp(booking, type);
  await booking.save();

  res.json({ success: true, message: `New ${type} OTP generated`, code: otp.code });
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

// POST /api/bookings/:id/rebook — customer re-books the same provider (UrbanCo-style)
export const rebook = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (String(booking.customerId) !== String(req.user._id)) {
    throw new ApiError(403, "You can only re-book your own bookings");
  }
  if (["pending", "accepted", "in_progress"].includes(booking.status)) {
    throw new ApiError(400, "This booking is still active");
  }

  const provider = await Provider.findById(booking.providerId);
  if (!provider) throw new ApiError(404, "This professional is no longer available");

  // Respect availability: pick the next free slot for tomorrow
  const day = parseDay(new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10));
  const booked = await getBookedLabels(provider._id, day);
  const allowed = buildSlots(provider, day, booked).filter((s) => s.available);
  if (allowed.length === 0) {
    throw new ApiError(409, "No slots available tomorrow — please book manually for another date");
  }

  const bookingData = {
    customerId: req.user._id,
    providerId: provider._id,
    categoryId: booking.categoryId,
    serviceDate: day,
    timeSlot: allowed[0].label,
    address: booking.address,
    problemDescription: `Re-booked: ${booking.problemDescription || "same service as before"}`,
    additionalInstructions: booking.additionalInstructions || "",
    estimatedPrice: booking.finalBill?.amount || booking.estimatedPrice,
    status: "pending",
    statusHistory: [{ status: "pending", by: req.user._id }],
    targetLocation: booking.targetLocation,
  };

  const created = await Booking.create(bookingData);

  await notify(
    provider.userId,
    created._id,
    "booking_created",
    "Repeat customer!",
    `${req.user.name} re-booked you for ${day} (${created.timeSlot}).`
  );

  await created.populate([
    { path: "providerId", select: "businessName startingPrice photo" },
    { path: "categoryId", select: "name" },
  ]);

  res.status(201).json({
    success: true,
    booking: created,
    message: `Re-booked for ${day} at ${created.timeSlot} — edit the slot anytime before they accept.`,
  });
});
