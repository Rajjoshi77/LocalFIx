import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getDashboard,
  getUsers,
  setUserBlocked,
  getProviders,
  verifyProvider,
  createCategory,
  deleteCategory,
} from "../controllers/adminController.js";

const router = Router();

router.use(protect, authorize("admin"));

router.get("/dashboard", getDashboard);
router.get("/users", getUsers);
router.patch("/users/:id/block", setUserBlocked);
router.get("/providers", getProviders);
router.patch("/providers/:id/verify", verifyProvider);
router.post("/categories", createCategory);
router.delete("/categories/:id", deleteCategory);

export default router;
