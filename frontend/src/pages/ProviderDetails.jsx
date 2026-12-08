import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";

const Stars = ({ rating }) => (
  <span className="text-amber-400">
    {"★".repeat(Math.round(rating))}
    <span className="text-zinc-300">{"★".repeat(5 - Math.round(rating))}</span>
  </span>
);

export default function ProviderDetails() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");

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
        <p className="mt-4 text-zinc-700">{error}</p>
        <Link to="/search" className="text-brand-600 hover:underline text-sm mt-2 inline-block">
          Back to search
        </Link>
      </div>
    );
  }

  if (!provider) {
    return <div className="max-w-5xl mx-auto px-4 py-10 text-zinc-500">Loading profile…</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <Link to="/search" className="text-sm text-zinc-500 hover:text-brand-600">
        ← Back to search results
      </Link>

      {/* Header card */}
      <Reveal>
      <div className="mt-4 bg-white rounded-2xl border border-zinc-200 p-6 flex flex-wrap gap-6 items-start shadow-sm">
        <div className="w-24 h-24 rounded-full bg-zinc-100 border border-zinc-200 overflow-hidden grid place-items-center text-3xl shrink-0">
          {provider.photo ? (
            <img src={provider.photo} alt={provider.businessName} className="w-full h-full object-cover" />
          ) : (
            "🛠️"
          )}
        </div>

        <div className="flex-1 min-w-[240px]">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900">{provider.businessName}</h1>
            {provider.verification?.idDoc?.status === "verified" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200">
                🆔 ID Verified
              </span>
            )}
            {provider.userId?.emailVerified && (
              <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-medium">
                ✉ Email verified
              </span>
            )}
            {provider.isVerified && (
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
                ✔ Platform approved
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                provider.availability?.isAvailable
                  ? "bg-green-100 text-green-700"
                  : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {provider.availability?.isAvailable ? "Available now" : "Currently unavailable"}
            </span>
          </div>
          <p className="text-zinc-500 mt-1">
            {provider.userId?.name} · {provider.serviceArea} · {provider.experience} years experience
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Stars rating={provider.averageRating || 0} />
            <span className="text-sm text-zinc-600">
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
          <div className="text-sm text-zinc-400">Starting from</div>
          <div className="text-4xl font-display font-medium tracking-tight text-zinc-900">₹{provider.startingPrice}</div>
          {provider.availability?.isAvailable ? (
            <Link
              to={`/booking/${provider._id}`}
              className="mt-3 inline-block px-6 py-2.5 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium text-sm"
            >
              Book Now
            </Link>
          ) : (
            <span className="mt-3 inline-block px-7 py-2.5 rounded-full bg-zinc-300 text-white font-medium text-sm cursor-not-allowed">
              Unavailable
            </span>
          )}
        </div>
      </div>
      </Reveal>

      {/* Description */}
      {provider.description && (
        <div className="mt-4 bg-white rounded-xl border border-zinc-200 p-6">
          <h2 className="font-semibold text-zinc-900 mb-2">About</h2>
          <p className="text-zinc-600 text-sm leading-relaxed">{provider.description}</p>
        </div>
      )}

      {/* Reviews */}
      <div className="mt-4 bg-white rounded-xl border border-zinc-200 p-6">
        <h2 className="font-semibold text-zinc-900 mb-4">
          Customer reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-zinc-500">No reviews yet.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r._id} className="border-b border-zinc-100 last:border-0 pb-4 last:pb-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Stars rating={r.rating} />
                  <span className="text-sm font-medium text-zinc-700">
                    {r.customerId?.name || "Customer"}
                  </span>
                  {r.verified !== false && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                      ✓ Verified booking
                    </span>
                  )}
                  {r.jobCategory && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-50 text-zinc-500 border border-zinc-200">
                      {r.jobCategory}
                    </span>
                  )}
                  <span className="text-xs text-zinc-400">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-zinc-600 mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
