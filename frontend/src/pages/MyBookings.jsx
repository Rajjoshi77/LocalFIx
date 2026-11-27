import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";
import StarRating from "../components/StarRating.jsx";

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-700",
  accepted: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
  in_progress: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
  reviewed: "bg-green-100 text-green-700",
  cancelled: "bg-zinc-100 text-zinc-500",
};
const STATUS_LABELS = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  in_progress: "In Progress",
  completed: "Completed",
  reviewed: "Reviewed",
  cancelled: "Cancelled",
};

export const StatusBadge = ({ status }) => (
  <span
    className={`px-2.5 py-1 rounded-full text-xs font-medium ${
      STATUS_STYLES[status] || "bg-zinc-100 text-zinc-500"
    }`}
  >
    {STATUS_LABELS[status] || status}
  </span>
);

export default function MyBookings() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [reviewFor, setReviewFor] = useState(null); // booking id
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: "" });
  const [submittingReview, setSubmittingReview] = useState(false);

  const load = () =>
    api
      .get("/bookings/my")
      .then((res) => setBookings(res.data.bookings))
      .catch((err) => setError(getErrorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  const openReview = (booking) => {
    setReviewFor(booking._id);
    setReviewForm({ rating: 0, comment: "" });
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setError("");
    if (!reviewForm.rating) {
      setError("Please select a star rating");
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post("/reviews", {
        bookingId: reviewFor,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      setReviewFor(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    setError("");
    try {
      await api.patch(`/bookings/${id}/cancel`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Your activity</span>
        <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-2">My Bookings</h1>
        <p className="text-zinc-500 mt-1 text-sm">Track your upcoming and past service requests.</p>
      </Reveal>

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {!bookings && !error && (
        <div className="mt-6 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-zinc-200 animate-pulse" />
          ))}
        </div>
      )}

      {bookings && bookings.length === 0 && (
        <div className="mt-10 text-center">
          <div className="text-4xl">📭</div>
          <p className="mt-4 font-medium text-zinc-700">No bookings yet</p>
          <Link
            to="/search"
            className="inline-block mt-4 px-6 py-2.5 rounded-full bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium"
          >
            Find a service
          </Link>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {bookings?.map((b) => (
          <div key={b._id} className="bg-white rounded-xl border border-zinc-200 p-5">
            <div className="flex flex-wrap items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-zinc-100 overflow-hidden grid place-items-center text-lg shrink-0">
                {b.providerId?.photo ? (
                  <img src={b.providerId.photo} alt="" className="w-full h-full object-cover" />
                ) : (
                  "🛠️"
                )}
              </div>
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-zinc-900">
                    {b.providerId?.businessName || "Provider"}
                  </h3>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-sm text-zinc-500 mt-1">
                  {b.categoryId?.name} · 📅 {fmtDate(b.serviceDate)} · 🕐 {b.timeSlot.replace("-", " – ")}
                </p>
                <p className="text-sm text-zinc-600 mt-1">📍 {b.address}</p>
                {b.problemDescription && (
                  <p className="text-sm text-zinc-500 mt-1">“{b.problemDescription}”</p>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs text-zinc-400">Estimated</div>
                <div className="font-bold text-zinc-900">₹{b.estimatedPrice}</div>
              </div>
            </div>

            <div className="mt-4 flex gap-2 justify-end">
              {b.status === "completed" && (
                <button
                  onClick={() => openReview(b)}
                  className="text-sm px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium"
                >
                  ⭐ Rate this service
                </button>
              )}
              <Link
                to={`/booking/${b.providerId?._id}`}
                className="text-sm px-3 py-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-100"
              >
                Book again
              </Link>
              {["pending", "accepted"].includes(b.status) && (
                <button
                  onClick={() => cancel(b._id)}
                  className="text-sm px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50"
                >
                  Cancel booking
                </button>
              )}
            </div>

            {reviewFor === b._id && (
              <form
                onSubmit={submitReview}
                className="mt-4 p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-zinc-700">Your rating:</span>
                  <StarRating
                    value={reviewForm.rating}
                    onChange={(n) => setReviewForm({ ...reviewForm, rating: n })}
                  />
                </div>
                <textarea
                  rows={2}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="How was the service? (optional)"
                  maxLength={1000}
                  className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setReviewFor(null)}
                    className="text-sm px-3 py-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="text-sm px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-60"
                  >
                    {submittingReview ? "Submitting…" : "Submit review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
