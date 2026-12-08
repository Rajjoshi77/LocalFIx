import Review from "../models/Review.js";
import Booking from "../models/Booking.js";
import Provider from "../models/Provider.js";
import Notification from "../models/Notification.js";
import mongoose from "mongoose";
import { asyncHandler, ApiError } from "../utils/helpers.js";

// GET /api/reviews/provider/:providerId - public reviews for a provider
export const getProviderReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ providerId: req.params.providerId })
    .populate("customerId", "name")
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, reviews });
});

// POST /api/reviews - customer reviews a completed booking
export const createReview = asyncHandler(async (req, res) => {
  if (req.user.role !== "customer") {
    throw new ApiError(403, "Only customers can submit reviews");
  }

  const { bookingId, rating, comment } = req.body;
  if (!bookingId) throw new ApiError(400, "bookingId is required");
  if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
    throw new ApiError(400, "Rating must be an integer between 1 and 5");
  }

  const booking = await Booking.findById(bookingId).populate("categoryId", "name");
  if (!booking) throw new ApiError(404, "Booking not found");

  if (String(booking.customerId) !== String(req.user._id)) {
    throw new ApiError(403, "You can only review your own bookings");
  }
  if (!["completed", "reviewed"].includes(booking.status)) {
    throw new ApiError(400, "Only completed bookings can be reviewed");
  }

  const existing = await Review.findOne({ bookingId });
  if (existing) {
    throw new ApiError(409, "This booking has already been reviewed");
  }

  const review = await Review.create({
    customerId: req.user._id,
    providerId: booking.providerId,
    bookingId,
    rating: Number(rating),
    comment: comment || "",
    verified: true,
    jobCategory: booking.categoryId?.name || "",
  });

  // Booking moves to 'reviewed'
  booking.status = "reviewed";
  booking.statusHistory.push({ status: "reviewed", by: req.user._id });
  await booking.save();

  // Incrementally update provider stats (keeps seeded demo counts intact)
  const provider = await Provider.findById(booking.providerId);
  if (provider) {
    const newCount = (provider.reviewCount || 0) + 1;
    provider.averageRating =
      Math.round(
        (((provider.averageRating || 0) * (provider.reviewCount || 0) + Number(rating)) /
          newCount) *
          10
      ) / 10;
    provider.reviewCount = newCount;
    await provider.save();
  }

  await review.populate("customerId", "name");

  // Quality gate: alert admins on low ratings or incomplete-work complaints
  const complaint = /incomplete|not done|dirty|bad behaviour|rude|scam|fake/i.test(comment || "");
  if (Number(rating) <= 2 || complaint) {
    const admins = await mongoose.model("User").find({ role: "admin" }).select("_id");
    await Promise.all(
      admins.map((a) =>
        Notification.create({
          userId: a._id,
          bookingId: booking._id,
          type: "audit",
          title: "Quality alert",
          message: `${req.user.name} rated ${rating}★${
            complaint ? " with a complaint" : ""
          } — review for possible re-service or penalty.`,
        })
      )
    );
  }

  res.status(201).json({ success: true, review });
});
