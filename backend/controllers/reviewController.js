import Review from "../models/Review.js";
import { asyncHandler } from "../utils/helpers.js";

// GET /api/reviews/provider/:providerId - public reviews for a provider
export const getProviderReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ providerId: req.params.providerId })
    .populate("customerId", "name")
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, reviews });
});
