import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getProviderReviews,
  createReview,
} from "../controllers/reviewController.js";

const router = Router();

router.get("/provider/:providerId", getProviderReviews);
router.post("/", protect, authorize("customer"), createReview);

export default router;
