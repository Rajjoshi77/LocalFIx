import { Router } from "express";

const router = Router();

router.get("/health", (req, res) => {
  res.json({ success: true, message: "LocalFix API is running", time: new Date().toISOString() });
});

export default router;
