import { Router } from "express";
import {
  getCategories,
  getCategory,
  classifyProblem,
} from "../controllers/categoryController.js";

const router = Router();

router.get("/", getCategories);
router.post("/classify", classifyProblem);
router.get("/:slug", getCategory);

export default router;
