import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";

const Stars = ({ rating }) => (
  <span className="text-amber-400">
    {"★".repeat(Math.round(rating))}
    <span className="text-slate-300">{"★".repeat(5 - Math.round(rating))}</span>
  </span>
);

export default function ProviderDetails() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [bookingNote, setBookingNote] = useState(false);

  useEffect(() => {
    api
      .get(`/providers/${id}`)
      .then((res) => setProvider(res.data.provider))
      .catch((err) => setError(getErrorMessage(err)));
    api
      .get(`/reviews/provider/${id}`)
      .then((res) => setReviews(res.data.reviews))
      .catch(() => {});
  }, [id]);

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="text-4xl">😔</div>
        <p className="mt-4 text-slate-700">{error}</p>
        <Link to="/search" className="text-brand-600 hover:underline text-sm mt-2 inline-block">
          Back to search
        </Link>
      </div>
    );
  }

  if (!provider) {
    return <div className="max-w-5xl mx-auto px-4 py-10 text-slate-500">Loading profile…</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <Link to="/search" className="text-sm text-slate-500 hover:text-brand-600">
        ← Back to search results
      </Link>

      {/* Header card */}
      <div className="mt-4 bg-white rounded-xl border border-slate-200 p-6 flex flex-wrap gap-6 items-start">
        <div className="w-24 h-24 rounded-full bg-slate-100 border border-slate-200 overflow-hidden grid place-items-center text-3xl shrink-0">
          {provider.photo ? (
            <img src={provider.photo} alt={provider.businessName} className="w-full h-full object-cover" />
          ) : (
            "🛠️"
          )}
        </div>

        <div className="flex-1 min-w-[240px]">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900">{provider.businessName}</h1>
            {provider.isVerified && (
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
                ✔ Verified
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                provider.availability?.isAvailable
                  ? "bg-green-100 text-green-700"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {provider.availability?.isAvailable ? "Available now" : "Currently unavailable"}
            </span>
          </div>
          <p className="text-slate-500 mt-1">
            {provider.userId?.name} · {provider.serviceArea} · {provider.experience} years experience
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Stars rating={provider.averageRating || 0} />
            <span className="text-sm text-slate-600">
              {(provider.averageRating || 0).toFixed(1)} ({provider.reviewCount || 0} reviews)
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {provider.categories?.map((c) => (
              <span key={c._id} className="px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-medium border border-brand-100">
                {c.name}
              </span>
            ))}
          </div>
        </div>

        <div className="text-right">
          <div className="text-sm text-slate-400">Starting from</div>
          <div className="text-3xl font-bold text-slate-900">₹{provider.startingPrice}</div>
          <button
            disabled={!provider.availability?.isAvailable}
            onClick={() => setBookingNote(true)}
            className="mt-3 px-6 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium text-sm"
          >
            {provider.availability?.isAvailable ? "Book Now" : "Unavailable"}
          </button>
          {bookingNote && (
            <p className="mt-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Booking opens in Week 4 – search results and profiles are live now!
            </p>
          )}
        </div>
      </div>

      {/* Description */}
      {provider.description && (
        <div className="mt-4 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-2">About</h2>
          <p className="text-slate-600 text-sm leading-relaxed">{provider.description}</p>
        </div>
      )}

      {/* Reviews */}
      <div className="mt-4 bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">
          Customer reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews yet.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r._id} className="border-b border-slate-100 last:border-0 pb-4 last:pb-0">
                <div className="flex items-center gap-2">
                  <Stars rating={r.rating} />
                  <span className="text-sm font-medium text-slate-700">
                    {r.customerId?.name || "Customer"}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
