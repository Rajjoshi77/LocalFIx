import { Router } from "express";
import { getCategories, getCategory } from "../controllers/categoryController.js";

const router = Router();

router.get("/", getCategories);
router.get("/:slug", getCategory);

export default router;
