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
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="h-4 w-40 bg-zinc-200 rounded animate-pulse" />
        <div className="mt-4 bg-white rounded-2xl border border-zinc-200 p-6 flex flex-wrap gap-6 items-start">
          <div className="w-24 h-24 rounded-full bg-zinc-200 animate-pulse shrink-0" />
          <div className="flex-1 min-w-[240px] space-y-3 py-2">
            <div className="h-7 w-64 bg-zinc-200 rounded animate-pulse" />
            <div className="h-4 w-80 bg-zinc-100 rounded animate-pulse" />
            <div className="h-4 w-48 bg-zinc-100 rounded animate-pulse" />
            <div className="flex gap-2 pt-2">{[...Array(3)].map((_, i) => <div key={i} className="h-6 w-24 bg-zinc-100 rounded-full animate-pulse" />)}</div>
          </div>
          <div className="space-y-2 text-right">
            <div className="h-8 w-24 bg-zinc-200 rounded animate-pulse ml-auto" />
            <div className="h-10 w-32 bg-brand-100 rounded-full animate-pulse" />
          </div>
        </div>
        <div className="mt-4 bg-white rounded-xl border border-zinc-200 p-6 space-y-2">
          <div className="h-5 w-24 bg-zinc-200 rounded animate-pulse" />
          <div className="h-4 w-full bg-zinc-100 rounded animate-pulse" />
          <div className="h-4 w-2/3 bg-zinc-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 pb-28 lg:pb-8">
      <Link to="/search" className="text-sm text-zinc-500 hover:text-brand-600">
        ← Back to search results
      </Link>

      {/* Header card */}
      <Reveal>
      <div className="mt-4 bg-white rounded-2xl border border-zinc-200 p-6 flex flex-wrap gap-6 items-start shadow-sm">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-100 to-brand-300 border border-brand-200 overflow-hidden grid place-items-center shrink-0 shadow-inner">
          {provider.photo ? (
            <img src={provider.photo} alt={provider.businessName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-2xl font-bold text-brand-700">
              {provider.businessName?.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
            </span>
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
              className="mt-3 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-medium text-sm active:scale-[0.97] transition-all shadow-lg shadow-brand-600/25"
            >
              Book now
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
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
          <p className="text-sm text-zinc-500">No reviews yet — verified ratings appear here after real completed jobs.</p>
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

      {/* Sticky booking bar (mobile) — always-one-tap conversion */}
      {provider.availability?.isAvailable && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-zinc-200 pl-4 pr-20 py-3 flex items-center gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <div>
            <div className="text-[11px] text-zinc-400 leading-tight">Starting from</div>
            <div className="font-bold text-zinc-900 leading-tight">₹{provider.startingPrice}</div>
          </div>
          <Link
            to={`/booking/${provider._id}`}
            className="ml-auto px-7 py-2.5 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 text-white text-sm font-medium shadow-md shadow-brand-600/25"
          >
            Book now →
          </Link>
        </div>
      )}
    </div>
  );
}
