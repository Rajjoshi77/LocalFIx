import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getVerifications,
  reviewIdVerification,
  getDashboard,
  getUsers,
  setUserBlocked,
  getProviders,
  verifyProvider,
  createCategory,
  deleteCategory,
  getBookings,
  cancelBooking,
} from "../controllers/adminController.js";

const router = Router();

router.use(protect, authorize("admin"));

router.get("/dashboard", getDashboard);
router.get("/users", getUsers);
router.get("/bookings", getBookings);
router.patch("/bookings/:id/cancel", cancelBooking);
router.patch("/users/:id/block", setUserBlocked);
router.get("/providers", getProviders);
router.get("/verifications", getVerifications);
router.patch("/verifications/:id", reviewIdVerification);
router.patch("/providers/:id/verify", verifyProvider);
router.post("/categories", createCategory);
router.delete("/categories/:id", deleteCategory);

export default router;
