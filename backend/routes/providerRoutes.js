import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import { uploadPhoto } from "../middleware/upload.js";
import {
  getMyProfile,
  updateMyProfile,
  uploadPhoto as uploadPhotoHandler,
  getPublicProfile,
  searchProviders,
} from "../controllers/providerController.js";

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

// Public profile
router.get("/:id", getPublicProfile);

export default router;
