import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name must be at most 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // never returned in queries by default
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[0-9+\-\s()]{7,15}$/, "Please provide a valid phone number"],
      default: "",
    },
    role: {
      type: String,
      enum: ["customer", "provider", "admin"],
      default: "customer",
    },
    address: {
      city: { type: String, default: "" },
      area: { type: String, default: "" },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [72.5714, 23.0225], // India (Gujarat center-ish) — users update via geolocation
      },
    },
    isBlocked: { type: Boolean, default: false },

    // Referral program
    referralCode: { type: String, unique: true, sparse: true },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    walletCredits: { type: Number, default: 0, min: 0 }, // rupees

    // Email lifecycle
    emailVerified: { type: Boolean, default: false },
    emailOtp: {
      code: { type: String },
      expiresAt: { type: Date },
    },
    passwordResetOtp: {
      code: { type: String },
      expiresAt: { type: Date },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Hash password before saving
userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

// Issue a 6-digit OTP stored on this user; returns the plain code
userSchema.methods.issueOtp = function (field, ttlMinutes) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  this[field] = { code, expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000) };
  return code;
};

userSchema.methods.checkOtp = function (field, code) {
  const otp = this[field];
  if (!otp?.code || !code) return false;
  if (otp.expiresAt < new Date()) return false;
  return otp.code === String(code).trim();
};

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;
