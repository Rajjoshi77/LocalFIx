import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getWallet, getMyReferrals } from "../controllers/walletController.js";

const router = Router();

router.use(protect);
router.get("/", getWallet);
router.get("/referrals", getMyReferrals);

export default router;
