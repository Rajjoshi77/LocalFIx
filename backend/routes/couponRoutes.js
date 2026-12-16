import { Router } from "express";
import rateLimit from "express-rate-limit";
import { protect, authorize } from "../middleware/auth.js";
import {
  validateCoupon,
  listCoupons,
  createCoupon,
  toggleCoupon,
  getBanner,
  updateBanner,
} from "../controllers/couponController.js";

const router = Router();
const couponLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false });

// Public: homepage banner
router.get("/banner", getBanner);

router.use(protect);
router.post("/validate", couponLimiter, authorize("customer"), validateCoupon);

// Admin
router.get("/admin/all", authorize("admin"), listCoupons);
router.post("/admin", authorize("admin"), createCoupon);
router.patch("/admin/:id/toggle", couponLimiter, authorize("admin"), toggleCoupon);
router.patch("/admin/banner", authorize("admin"), updateBanner);

export default router;
