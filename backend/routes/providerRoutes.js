import { Router } from "express";
import { protect, authorize, optionalAuth } from "../middleware/auth.js";
import { uploadPhoto } from "../middleware/upload.js";
import {
  getMyProfile,
  updateMyProfile,
  uploadPhoto as uploadPhotoHandler,
  getPublicProfile,
  searchProviders,
  getMyStats,
} from "../controllers/providerController.js";
import { getProviderBookings, getAvailableSlots } from "../controllers/bookingController.js";

const router = Router();

// Search (public)
router.get("/", searchProviders);

// Own profile (provider only)
router.get("/me", protect, authorize("provider"), getMyProfile);
router.put("/me", protect, authorize("provider"), updateMyProfile);
router.post(
  "/me/photo",
  protect,
  authorize("provider"),
  uploadPhoto.single("photo"),
  uploadPhotoHandler
);

// Provider's incoming bookings + dashboard stats
router.get("/me/bookings", protect, authorize("provider"), getProviderBookings);
router.get("/me/stats", protect, authorize("provider"), getMyStats);

// Public profile (optional auth so owners/admins can preview unverified profiles)
router.get("/:id/slots", getAvailableSlots);
router.get("/:id", optionalAuth, getPublicProfile);

export default router;
