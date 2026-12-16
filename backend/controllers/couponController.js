import Coupon from "../models/Coupon.js";
import OfferBanner from "../models/OfferBanner.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";

// POST /api/coupons/validate — customer { code, amount }
export const validateCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body?.code || "").trim().toUpperCase();
  const amount = Number(req.body?.amount) || 0;
  const coupon = await Coupon.findOne({ code });
  if (!coupon) throw new ApiError(404, "Invalid coupon code");
  const discount = coupon.discountFor(amount);
  if (discount <= 0) {
    const why = coupon.expiresAt < new Date()
      ? "This coupon has expired"
      : coupon.usageLimit && coupon.usedCount >= coupon.usageLimit
        ? "This coupon has been fully claimed"
        : `Minimum order ₹${coupon.minOrder} required`;
    throw new ApiError(400, why);
  }
  res.json({
    success: true,
    discount,
    code: coupon.code,
    message: `Coupon applied — ₹${discount} off ✓`,
  });
});

// ── Admin ──
export const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const { code, type, value, minOrder, maxDiscount, expiresAt, usageLimit, label } = req.body;
  if (!code || !value) throw new ApiError(400, "Code and value are required");
  if (await Coupon.findOne({ code: code.toUpperCase() })) {
    throw new ApiError(409, "A coupon with this code already exists");
  }
  const coupon = await Coupon.create({
    code: code.toUpperCase(),
    type: ["flat", "percent"].includes(type) ? type : "flat",
    value: Number(value),
    minOrder: Number(minOrder) || 0,
    maxDiscount: Number(maxDiscount) || 0,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    usageLimit: Number(usageLimit) || 0,
    label: String(label || "").slice(0, 120),
  });
  res.json({ success: true, coupon, message: `Coupon ${coupon.code} created ✓` });
});

export const toggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, "Coupon not found");
  coupon.active = !coupon.active;
  await coupon.save();
  res.json({ success: true, coupon, message: `Coupon ${coupon.code} ${coupon.active ? "activated" : "deactivated"}` });
});

// ── Banner ──
export const getBanner = asyncHandler(async (req, res) => {
  const banner = await OfferBanner.get();
  res.json({ success: true, banner });
});

export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await OfferBanner.get();
  const { title, subtitle, code, link, active } = req.body;
  if (title !== undefined) banner.title = String(title).slice(0, 80);
  if (subtitle !== undefined) banner.subtitle = String(subtitle).slice(0, 120);
  if (code !== undefined) banner.code = String(code).toUpperCase().slice(0, 24);
  if (link !== undefined) banner.link = String(link).slice(0, 200) || "/search";
  if (active !== undefined) banner.active = Boolean(active);
  await banner.save();
  res.json({ success: true, banner, message: banner.active ? "Banner live ✓" : "Banner hidden" });
});
