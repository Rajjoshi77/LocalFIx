import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import providerRoutes from "./routes/providerRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";

// Fail fast with a readable message instead of mysterious runtime errors.
// (classic deploy issue: .env is gitignored, so the host needs env vars set in its dashboard)
const missing = ["MONGO_URI", "JWT_SECRET"].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(
    `\n❌ Missing required environment variables: ${missing.join(", ")}\n` +
      "   Set them in your hosting dashboard (Render/Vercel → Environment), then redeploy.\n"
  );
  process.exit(1);
}

connectDB();

const app = express();

// Behind a proxy (Render/Vercel) so rate limiting sees real IPs
app.set("trust proxy", 1);

// ── Security headers ─────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // allow images from frontend origin
  })
);

// ── CORS ─────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_URL?.split(",").map((s) => s.trim()) || "http://localhost:5173",
    credentials: true,
  })
);

// ── Body parsing ─────────────────────────────────────────────────
app.use(
  express.json({
    limit: "1mb",
    // Keep the raw body for Razorpay webhook HMAC verification
    verify: (req, _res, buf) => {
      if (req.originalUrl?.includes("/api/payments/webhook")) req.rawBody = buf;
    },
  })
);
app.use(cookieParser());

// ── NoSQL injection sanitizer (strips $ / dotted keys) ───────────
const sanitize = (obj) => {
  if (typeof obj !== "object" || obj === null) return obj;
  if (Array.isArray(obj)) return obj.map(sanitize);
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    const safeKey = key.replace(/^\$+|\./g, "_");
    clean[safeKey] = sanitize(value);
  }
  return clean;
};
app.use((req, _res, next) => {
  if (req.body && typeof req.body === "object") req.body = sanitize(req.body);
  next();
});

// ── Rate limiting ────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests. Please slow down." },
});
app.use(globalLimiter);

// ── Uploaded images ──────────────────────────────────────────────
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── Routes ───────────────────────────────────────────────────────
app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/providers", providerRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/wallet", walletRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`GlobalFix API listening on http://localhost:${PORT} (${isProd ? "production" : "development"})`);
});

// ── Graceful shutdown ────────────────────────────────────────────
const shutdown = (signal) => {
  console.log(`${signal} received — shutting down gracefully`);
  server.close(async () => {
    const mongoose = (await import("mongoose")).default;
    await mongoose.connection.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Surface unexpected crashes instead of dying silently
process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
});
