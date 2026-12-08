import User from "../models/User.js";
import Provider from "../models/Provider.js";
import Notification from "../models/Notification.js";
import Category from "../models/Category.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";

// GET /api/admin/dashboard - platform statistics & analytics
export const getDashboard = asyncHandler(async (req, res) => {
  const [totalCustomers, totalProviders, pendingVerifications, totalBookings, bookings, paymentAgg] =
    await Promise.all([
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "provider" }),
      Provider.countDocuments({ verificationStatus: "pending" }),
      Booking.countDocuments(),
      Booking.find().populate("categoryId", "name").select("status estimatedPrice categoryId"),
      Payment.aggregate([
        { $match: { status: "paid" } },
        {
          $group: {
            _id: null,
            collected: { $sum: "$amount" },
            commission: { $sum: "$commissionAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  // Bookings by status
  const bookingsByStatus = {};
  for (const b of bookings) {
    bookingsByStatus[b.status] = (bookingsByStatus[b.status] || 0) + 1;
  }

  // Top categories by booking volume
  const categoryCounts = {};
  for (const b of bookings) {
    const name = b.categoryId?.name || "Unknown";
    categoryCounts[name] = (categoryCounts[name] || 0) + 1;
  }
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // Estimated platform revenue (cash-on-service, completed jobs)
  const estimatedRevenue = bookings
    .filter((b) => ["completed", "reviewed"].includes(b.status))
    .reduce((sum, b) => sum + (b.estimatedPrice || 0), 0);

  const avgProviderRating =
    Math.round(
      (await Provider.aggregate([{ $match: { isVerified: true } }, { $group: { _id: null, avg: { $avg: "$averageRating" } } }]))[0]?.avg * 10
    ) / 10 || 0;

  const recentBookings = await Booking.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("customerId", "name")
    .populate("categoryId", "name")
    .populate("providerId", "businessName");

  res.json({
    success: true,
    stats: {
      totalCustomers,
      totalProviders,
      pendingVerifications,
      totalBookings,
      estimatedRevenue,
      avgProviderRating,
    },
    bookingsByStatus,
    topCategories,
    recentBookings,
    payments: {
      collected: paymentAgg[0]?.collected || 0,
      commission: paymentAgg[0]?.commission || 0,
      paidCount: paymentAgg[0]?.count || 0,
    },
  });
});

// GET /api/admin/users (paginated, searchable)
export const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 20);
  const { role, q } = req.query;

  const filter = {};
  if (role && ["customer", "provider", "admin"].includes(role)) filter.role = role;
  if (q) {
    const rx = { $regex: String(q).slice(0, 60), $options: "i" };
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, users, total, page, pages: Math.ceil(total / limit) });
});

// GET /api/admin/bookings (paginated, status filter)
export const getBookings = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 20);
  const { status } = req.query;

  const filter = {};
  if (status && Booking.schema.path("status").enumValues.includes(status)) {
    filter.status = status;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("customerId", "name email")
      .populate("providerId", "businessName"),
    Booking.countDocuments(filter),
  ]);

  res.json({ success: true, bookings, total, page, pages: Math.ceil(total / limit) });
});

// PATCH /api/admin/bookings/:id/cancel — admin force-cancels a booking
export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (["completed", "cancelled"].includes(booking.status)) {
    throw new ApiError(400, `Cannot cancel a ${booking.status} booking`);
  }

  booking.status = "cancelled";
  booking.statusHistory.push({ status: "cancelled", by: req.user._id });
  await booking.save();

  await Notification.create({
    userId: booking.customerId,
    type: "booking",
    title: "Booking cancelled",
    message: `Your booking on ${booking.serviceDate.toDateString()} was cancelled by an administrator.`,
    link: `/my-bookings`,
  });
  const providerUser = await Provider.findById(booking.providerId).select("userId");
  if (providerUser) {
    await Notification.create({
      userId: providerUser.userId,
      type: "booking",
      title: "Booking cancelled",
      message: `A booking on ${booking.serviceDate.toDateString()} was cancelled by an administrator.`,
      link: `/provider/bookings`,
    });
  }

  res.json({ success: true, booking });
});

// PATCH /api/admin/users/:id/block - block or unblock a user
export const setUserBlocked = asyncHandler(async (req, res) => {
  const { isBlocked } = req.body;
  if (typeof isBlocked !== "boolean") {
    throw new ApiError(400, "isBlocked must be true or false");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found");
  if (user.role === "admin") {
    throw new ApiError(403, "Admin accounts cannot be blocked");
  }
  if (user._id.equals(req.user._id)) {
    throw new ApiError(403, "You cannot block your own account");
  }

  user.isBlocked = isBlocked;
  await user.save();
  res.json({ success: true, user });
});

// GET /api/admin/providers - all providers with owner details
export const getProviders = asyncHandler(async (req, res) => {
  const providers = await Provider.find()
    .populate("userId", "name email isBlocked")
    .populate("categories", "name")
    .sort({ createdAt: -1 });
  res.json({ success: true, providers });
});

// PATCH /api/admin/providers/:id/verify - approve or reject verification
export const verifyProvider = asyncHandler(async (req, res) => {
  const { verificationStatus } = req.body;
  if (!["approved", "rejected", "pending"].includes(verificationStatus)) {
    throw new ApiError(400, "verificationStatus must be approved, rejected or pending");
  }

  const provider = await Provider.findById(req.params.id);
  if (!provider) throw new ApiError(404, "Provider not found");

  provider.verificationStatus = verificationStatus;
  provider.isVerified = verificationStatus === "approved";
  await provider.save();

  res.json({ success: true, provider });
});

// POST /api/admin/categories - create a category
export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon } = req.body;
  if (!name || !name.trim()) throw new ApiError(400, "Category name is required");

  const exists = await Category.findOne({
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  });
  if (exists) throw new ApiError(409, "A category with this name already exists");

  const category = await Category.create({ name: name.trim(), description, icon });
  res.status(201).json({ success: true, category });
});

// DELETE /api/admin/categories/:id - soft delete (deactivate)
export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, "Category not found");

  category.isActive = false;
  await category.save();
  res.json({ success: true, message: `Category '${category.name}' deactivated` });
});

// GET /api/admin/verifications - pending ID-verification queue
export const getVerifications = asyncHandler(async (req, res) => {
  const providers = await Provider.find({ "verification.idDoc.status": "pending" })
    .populate("userId", "name email")
    .sort({ createdAt: 1 });
  res.json({ success: true, providers });
});

// PATCH /api/admin/verifications/:providerId - approve/reject a submitted ID
export const reviewIdVerification = asyncHandler(async (req, res) => {
  const { decision, note } = req.body;
  if (!["verified", "rejected"].includes(decision)) {
    throw new ApiError(400, "decision must be verified or rejected");
  }
  const provider = await Provider.findById(req.params.id);
  if (!provider) throw new ApiError(404, "Provider not found");
  if (provider.verification?.idDoc?.status !== "pending") {
    throw new ApiError(400, "No pending ID verification for this provider");
  }

  provider.verification.idDoc.status = decision;
  provider.verification.idDoc.note = note || "";
  provider.verification.idDoc.reviewedAt = new Date();
  if (decision === "verified") {
    // ID verification implies platform trust
    provider.isVerified = true;
    if (provider.verificationStatus !== "approved") provider.verificationStatus = "approved";
  }
  await provider.save();

  await Notification.create({
    userId: provider.userId,
    type: "general",
    title: decision === "verified" ? "✅ ID verified" : "ID verification rejected",
    message:
      decision === "verified"
        ? "Your government ID is verified. Your profile now shows the ID-Verified badge."
        : `Your ID could not be verified.${note ? " Reason: " + note : ""} Please resubmit a clearer photo.`,
    link: "/provider/profile",
  });

  res.json({ success: true, provider });
});
