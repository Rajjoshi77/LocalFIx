import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  createBooking,
  getMyBookings,
  getProviderBookings,
  updateBookingStatus,
  cancelBooking,
} from "../controllers/bookingController.js";

const router = Router();

router.use(protect);

// Customer routes (registered before /:id)
router.get("/my", authorize("customer"), getMyBookings);
router.post("/", authorize("customer"), createBooking);
router.patch("/:id/cancel", authorize("customer"), cancelBooking);

// Provider routes
router.patch("/:id/status", authorize("provider"), updateBookingStatus);

export default router;
export { getProviderBookings };
