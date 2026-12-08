import Provider from "../models/Provider.js";
import Category from "../models/Category.js";
import Review from "../models/Review.js";
import mongoose from "mongoose";
import { asyncHandler, ApiError, haversineKm } from "../utils/helpers.js";
import { saveUpload } from "../utils/uploadStorage.js";

// GET /api/providers/me/stats - dashboard stats for the logged-in provider
export const getMyStats = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const Booking = mongoose.model("Booking");
  const providerId = provider._id;

  const EARNED = ["completed", "reviewed"]; // reviewed = completed + customer left a review
  const [totals, byStatus, recent, reviewAgg] = await Promise.all([
    Booking.aggregate([
      { $match: { providerId } },
      {
        $group: {
          _id: null,
          totalJobs: { $sum: 1 },
          earnedJobs: {
            $sum: { $cond: [{ $in: ["$status", EARNED] }, 1, 0] },
          },
          revenue: {
            $sum: { $cond: [{ $in: ["$status", EARNED] }, "$estimatedPrice", 0] },
          },
          potential: {
            $sum: {
              $cond: [
                { $in: ["$status", ["pending", "accepted", "in_progress"]] },
                "$estimatedPrice",
                0,
              ],
            },
          },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { providerId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Booking.find({ providerId, status: { $in: EARNED } })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate("customerId", "name"),
    Review.aggregate([
      { $match: { providerId } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          avg: { $avg: "$rating" },
        },
      },
    ]),
  ]);

  const statusCounts = {};
  for (const s of byStatus) statusCounts[s._id] = s.count;

  res.json({
    success: true,
    stats: {
      totalJobs: totals[0]?.totalJobs || 0,
      completedJobs: totals[0]?.earnedJobs || 0,
      pendingJobs: (statusCounts.pending || 0) + (statusCounts.accepted || 0) + (statusCounts.in_progress || 0),
      revenue: totals[0]?.revenue || 0,
      potentialRevenue: totals[0]?.potential || 0,
      // Ratings come straight from real review documents (source of truth)
      rating: reviewAgg[0]?.avg ? Math.round(reviewAgg[0].avg * 10) / 10 : 0,
      reviewCount: reviewAgg[0]?.count || 0,
      isVerified: provider.isVerified,
      recentCompleted: recent.map((b) => ({
        _id: b._id,
        customer: b.customerId?.name,
        serviceDate: b.serviceDate,
        amount: b.estimatedPrice,
        status: b.status,
      })),
    },
  });
});

// GET /api/providers/me - provider's own profile
export const getMyProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id }).populate(
    "categories",
    "name slug icon"
  );
  if (!provider) throw new ApiError(404, "Provider profile not found");
  res.json({ success: true, provider });
});

// PUT /api/providers/me - update provider's own profile
export const updateMyProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");

  const allowed = [
    "businessName",
    "description",
    "experience",
    "startingPrice",
    "serviceRadius",
    "serviceArea",
    "availability",
    "razorpayAccountId",
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      provider[key] = String(req.body[key] || "").trim();
    }
  }

  if (req.body.categories !== undefined) {
    if (!Array.isArray(req.body.categories)) {
      throw new ApiError(400, "categories must be an array of category ids");
    }
    provider.categories = req.body.categories;
  }

  if (req.body.coordinates !== undefined) {
    const [lng, lat] = req.body.coordinates;
    if (
      !Array.isArray(req.body.coordinates) ||
      typeof lng !== "number" ||
      typeof lat !== "number" ||
      lng < -180 ||
      lng > 180 ||
      lat < -90 ||
      lat > 90
    ) {
      throw new ApiError(400, "coordinates must be [longitude, latitude]");
    }
    provider.location.coordinates = [lng, lat];
  }

  await provider.save();
  await provider.populate("categories", "name slug icon");
  res.json({ success: true, provider });
});

// POST /api/providers/me/photo - upload profile photo (multipart, field: photo)
export const uploadPhoto = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");
  if (!req.file) throw new ApiError(400, "Please select an image file");

  provider.photo = await saveUpload(req.file);
  await provider.save();

  res.json({ success: true, photo: provider.photo });
});

// GET /api/providers - search & filter verified providers
// Query: category (id or slug), lat, lng, radius (km), minRating, maxPrice, sort (smart|rating|price|distance)
export const searchProviders = asyncHandler(async (req, res) => {
  const {
    category,
    lat,
    lng,
    radius = 10,
    minRating = 0,
    maxPrice,
    sort = "smart",
  } = req.query;

  const query = { isVerified: true };

  // Category by id or slug
  if (category) {
    const cat = mongoose.isValidObjectId(category)
      ? await Category.findById(category)
      : await Category.findOne({ slug: category });
    if (!cat) return res.json({ success: true, providers: [] });
    query.categories = cat._id;
  }

  const latN = Number(lat);
  const lngN = Number(lng);
  const hasCoords = lat !== undefined && lng !== undefined && !isNaN(latN) && !isNaN(lngN);
  const radiusKm = Math.min(Math.max(Number(radius) || 10, 1), 100);

  // Geospatial filter with 2dsphere $near
  if (hasCoords) {
    query.location = {
      $near: {
        $geometry: { type: "Point", coordinates: [lngN, latN] },
        $maxDistance: radiusKm * 1000,
      },
    };
  }

  if (Number(minRating) > 0) query.averageRating = { $gte: Number(minRating) };
  if (maxPrice !== undefined && maxPrice !== "") {
    query.startingPrice = { $lte: Number(maxPrice) };
  }

  const providers = await Provider.find(query)
    .populate("categories", "name slug icon")
    .populate("userId", "name emailVerified")
    .limit(50)
    .lean();

  // Distance + smart ranking score: 0.4*rating + 0.3*proximity + 0.2*availability + 0.1*experience
  const results = providers.map((p) => {
    const [pLng, pLat] = p.location?.coordinates || [];
    const distanceKm = hasCoords ? haversineKm(latN, lngN, pLat, pLng) : null;
    const R = (p.averageRating || 0) / 5;
    const D = hasCoords ? Math.max(0, 1 - (distanceKm || 0) / radiusKm) : 0.5;
    const A = p.availability?.isAvailable ? 1 : 0;
    const E = Math.min(p.experience || 0, 10) / 10;
    const score = 0.4 * R + 0.3 * D + 0.2 * A + 0.1 * E;
    return { ...p, distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null, score: Math.round(score * 1000) / 1000 };
  });

  switch (sort) {
    case "rating":
      results.sort((a, b) => b.averageRating - a.averageRating);
      break;
    case "price":
      results.sort((a, b) => a.startingPrice - b.startingPrice);
      break;
    case "distance":
      results.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
      break;
    default: // smart
      results.sort((a, b) => b.score - a.score);
  }

  res.json({ success: true, count: results.length, providers: results });
});

// GET /api/providers/:id - public provider profile
export const getPublicProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id)
    .populate("categories", "name slug icon")
    .populate("userId", "name emailVerified");

  if (!provider) throw new ApiError(404, "Provider not found");

  // Unverified profiles are only visible to their owner and admins
  const isOwner = provider.userId?._id?.toString() === req.user?._id?.toString();
  if (!provider.isVerified && !isOwner && req.user?.role !== "admin") {
    throw new ApiError(404, "Provider not found");
  }

  res.json({ success: true, provider });
});

// POST /api/providers/me/verify-id - provider submits a government ID for review
// (multipart: idDoc file + docType + idLast4)
export const submitIdVerification = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) throw new ApiError(404, "Provider profile not found");
  if (!req.file) throw new ApiError(400, "Please upload a photo of your ID");
  const { docType, idLast4 } = req.body;
  if (!["aadhaar", "pan", "driving_licence", "voter_id"].includes(docType)) {
    throw new ApiError(400, "Invalid document type");
  }
  const last4 = String(idLast4 || "").replace(/\D/g, "").slice(-4);
  if (last4.length !== 4) throw new ApiError(400, "Enter the last 4 digits of the ID");

  const url = await saveUpload(req.file);
  provider.verification = provider.verification || {};
  provider.verification.idDoc = {
    url,
    docType,
    maskedId: `XXXX XXXX ${last4}`,
    status: "pending",
    note: "",
    reviewedAt: undefined,
  };
  await provider.save();

  res.json({
    success: true,
    message: "ID submitted — our team reviews it within 24 hours.",
    verification: { status: "pending", docType, maskedId: provider.verification.idDoc.maskedId },
  });
});

// GET /api/providers/me/verify-id - provider checks their verification status
export const getIdVerification = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ userId: req.user._id }).select("verification isVerified verificationStatus");
  if (!provider) throw new ApiError(404, "Provider profile not found");
  const doc = provider.verification?.idDoc || {};
  res.json({
    success: true,
    isVerified: provider.isVerified,
    accountStatus: provider.verificationStatus,
    idDoc: {
      status: doc.status || "none",
      docType: doc.docType || "",
      maskedId: doc.maskedId || "",
      note: doc.note || "",
      reviewedAt: doc.reviewedAt,
    },
  });
});
