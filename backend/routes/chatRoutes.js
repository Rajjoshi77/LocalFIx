import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getMessages, sendMessage } from "../controllers/chatController.js";

const router = Router();

router.use(protect);
router.get("/bookings/:id/messages", getMessages);
router.post("/bookings/:id/messages", sendMessage);

export default router;
