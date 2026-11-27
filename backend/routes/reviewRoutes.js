import { Router } from "express";
import { getProviderReviews } from "../controllers/reviewController.js";

const router = Router();

router.get("/provider/:providerId", getProviderReviews);

export default router;
