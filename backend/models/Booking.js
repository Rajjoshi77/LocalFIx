import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    serviceDate: {
      type: Date,
      required: [true, "Service date is required"],
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
    },
    address: {
      type: String,
      required: [true, "Service address is required"],
      maxlength: 200,
    },
    problemDescription: { type: String, default: "", maxlength: 1000 },
    additionalInstructions: { type: String, default: "", maxlength: 500 },
    estimatedPrice: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "rejected",
        "in_progress",
        "completed",
        "reviewed",
        "cancelled",
      ],
      default: "pending",
      index: true,
    },
    statusHistory: [
      {
        status: String,
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
    ],
    paymentMethod: { type: String, default: "cash_on_service" },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "online", "cash", "refunded"],
      default: "unpaid",
      index: true,
    },

    // ── Arrival & identity verification ──
    targetLocation: {
      lat: { type: Number },
      lng: { type: Number },
      label: { type: String }, // what the address was geocoded to
    },
    arrival: {
      arrivedAt: { type: Date },
      coords: {
        lat: { type: Number },
        lng: { type: Number },
      },
      distanceKm: { type: Number }, // provider GPS → customer address
      verified: { type: Boolean, default: false },
    },
    identitySelfie: { type: String }, // uploaded photo path

    // ── Start / End OTP ──
    otp: {
      start: {
        code: { type: String },
        expiresAt: { type: Date },
      },
      end: {
        code: { type: String },
        expiresAt: { type: Date },
      },
    },

    // ── Job progress ──
    timer: {
      startedAt: { type: Date },
      completedAt: { type: Date },
      durationMinutes: { type: Number },
      flaggedFast: { type: Boolean, default: false },
    },
    photos: {
      before: [{ type: String }],
      after: [{ type: String }],
    },

    // ── Final invoice ──
    finalBill: {
      amount: { type: Number },
      generatedAt: { type: Date },
    },

    // ── Live tracking (provider pings while job is active) ──
    track: {
      lat: { type: Number },
      lng: { type: Number },
      updatedAt: { type: Date },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Prevent overlapping bookings for the same provider at the same date/time
bookingSchema.index({ providerId: 1, serviceDate: 1, timeSlot: 1 });
bookingSchema.index({ customerId: 1, createdAt: -1 });

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
