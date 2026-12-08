import mongoose from "mongoose";

const providerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
      maxlength: [80, "Business name must be at most 80 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description must be at most 1000 characters"],
      default: "",
    },
    experience: {
      type: Number, // years
      min: 0,
      max: 60,
      default: 0,
    },
    photo: { type: String, default: "" },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
      },
    ],
    startingPrice: {
      type: Number,
      min: 0,
      default: 299,
    },
    serviceRadius: {
      type: Number, // km
      min: 1,
      max: 50,
      default: 10,
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [72.5714, 23.0225],
      },
    },
    serviceArea: { type: String, default: "" }, // city name, e.g. Pune
    // Razorpay Route linked-account id (acc_xxx) — when set, the provider's
    // share is transferred DIRECTLY to their bank at payment time.
    razorpayAccountId: { type: String, trim: true, default: "" },
    availability: {
      days: {
        type: [Number], // 0=Sun ... 6=Sat
        default: [1, 2, 3, 4, 5, 6],
      },
      startTime: { type: String, default: "09:00" }, // "HH:mm" 24h
      endTime: { type: String, default: "18:00" },
      slotMinutes: { type: Number, default: 60 },
      isAvailable: { type: Boolean, default: true },
    },
    isVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    // Trust layer: government-ID verification (Aadhaar / PAN / DL / Voter ID)
    verification: {
      idDoc: {
        url: { type: String, default: "" },
        docType: { type: String, enum: ["aadhaar", "pan", "driving_licence", "voter_id", ""], default: "" },
        maskedId: { type: String, default: "" }, // e.g. XXXX XXXX 1234
        status: { type: String, enum: ["none", "pending", "verified", "rejected"], default: "none" },
        note: { type: String, default: "" },
        reviewedAt: { type: Date },
      },
    },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    totalJobs: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Geospatial index for $near queries
providerSchema.index({ location: "2dsphere" });
// Compound index for common search filters
providerSchema.index({ categories: 1, isVerified: 1 });
providerSchema.index({ startingPrice: 1 });

const Provider = mongoose.model("Provider", providerSchema);
export default Provider;
