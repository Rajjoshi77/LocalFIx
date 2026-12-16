import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    type: { type: String, enum: ["flat", "percent"], default: "flat" },
    value: { type: Number, required: true, min: 1 }, // ₹ or %
    minOrder: { type: Number, default: 0 },
    maxDiscount: { type: Number, default: 0 }, // cap for percent type (0 = no cap)
    expiresAt: { type: Date },
    usageLimit: { type: Number, default: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    label: { type: String, maxlength: 120 }, // human description for admin
  },
  { timestamps: true }
);

couponSchema.methods.discountFor = function (amount) {
  if (!this.active) return 0;
  if (this.expiresAt && this.expiresAt < new Date()) return 0;
  if (this.usageLimit && this.usedCount >= this.usageLimit) return 0;
  if (amount < this.minOrder) return 0;
  let d = this.type === "flat" ? this.value : (amount * this.value) / 100;
  if (this.type === "percent" && this.maxDiscount) d = Math.min(d, this.maxDiscount);
  return Math.min(Math.round(d * 100) / 100, amount);
};

const Coupon = mongoose.model("Coupon", couponSchema);
export default Coupon;
