import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import { uploadJobPhoto } from "../middleware/upload.js";
import {
  createBooking,
  getMyBookings,
  getProviderBookings,
  updateBookingStatus,
  cancelBooking,
  verifyArrival,
  uploadSelfie,
  addJobPhotos,
  startJobWithOtp,
  endJobWithOtp,
  getBookingDetails,
  regenerateOtp,
  updateLocation,
  getTracking,
  rebook,
} from "../controllers/bookingController.js";

const router = Router();

router.use(protect);

// Customer routes (registered before /:id)
router.get("/my", authorize("customer"), getMyBookings);
router.post("/", authorize("customer"), createBooking);
router.patch("/:id/cancel", authorize("customer"), cancelBooking);
router.post("/:id/rebook", authorize("customer"), rebook);
router.post("/:id/otp/regenerate", authorize("customer"), regenerateOtp);

// Provider job-verification flow
router.post("/:id/verify-arrival", authorize("provider"), verifyArrival);
router.post("/:id/location", authorize("provider"), updateLocation);
router.post("/:id/selfie", authorize("provider"), uploadJobPhoto.single("photo"), uploadSelfie);
router.post("/:id/start", authorize("provider"), startJobWithOtp);
router.post("/:id/photos", authorize("provider"), uploadJobPhoto.array("photos", 8), addJobPhotos);
router.post("/:id/end", authorize("provider"), endJobWithOtp);

// Provider routes
router.patch("/:id/status", authorize("provider"), updateBookingStatus);

// Live tracking (customer watches provider)
router.get("/:id/track", getTracking);

// Detail view (any authenticated party who owns the booking)
router.get("/:id", getBookingDetails);

export default router;
export { getProviderBookings };
