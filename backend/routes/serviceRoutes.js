import { Router } from "express";
import { getCategories, getCategory, classifyProblem } from "../controllers/categoryController.js";
import { assistantChat } from "../utils/assistantChat.js";
import { optionalAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", getCategories);
router.post("/classify", classifyProblem);
router.post("/chat", optionalAuth, assistantChat);
router.get("/:slug", getCategory);

export default router;
