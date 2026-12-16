import mongoose from "mongoose";

// Single-doc site banner (admin editable) — shown on the homepage
const offerBannerSchema = new mongoose.Schema(
  {
    title: { type: String, maxlength: 80 },
    subtitle: { type: String, maxlength: 120 },
    code: { type: String, maxlength: 24 },
    link: { type: String, maxlength: 200, default: "/search" },
    active: { type: Boolean, default: false },
  },
  { timestamps: true }
);
offerBannerSchema.statics.get = async function () {
  return (await this.findOne()) || (await this.create({}));
};

const OfferBanner = mongoose.model("OfferBanner", offerBannerSchema);
export default OfferBanner;
