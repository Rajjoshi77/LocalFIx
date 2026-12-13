import { Link } from "react-router-dom";

const Stars = ({ rating }) => (
  <span className="text-amber-400 text-sm" title={`${rating} / 5`}>
    {"★".repeat(Math.round(rating))}
    <span className="text-zinc-300">{"★".repeat(5 - Math.round(rating))}</span>
    <span className="text-zinc-500 ml-1">{rating > 0 ? rating.toFixed(1) : "New"}</span>
  </span>
);

export default function ProviderCard({ provider }) {
  const p = provider;
  const category = p.categories?.[0];
  const idVerified = p.verification?.idDoc?.status === "verified";
  const emailVerified = !!p.userId?.emailVerified;

  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5 hover:border-brand-400 hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col">
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-100 to-brand-200 border border-brand-200 overflow-hidden grid place-items-center shrink-0">
          {p.photo ? (
            <img src={p.photo} alt={p.businessName} loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <span className="font-bold text-brand-700">
              {p.businessName?.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-zinc-900 truncate">{p.businessName}</h3>
          <p className="text-sm text-zinc-500">
            {category?.name || "Service"}
            {p.userId?.name ? ` · ${p.userId.name}` : ""}
          </p>
          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
            {idVerified && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                🆔 ID Verified
              </span>
            )}
            {emailVerified && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 font-medium">
                ✉ Verified
              </span>
            )}
            {(p.totalJobs || 0) >= 10 && (
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                🏅 {p.totalJobs}+ jobs
              </span>
            )}
          </div>
        </div>
        {p.availability?.isAvailable && (
          <span className="ml-auto shrink-0 px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
            Available
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3 text-sm text-zinc-600">
        <Stars rating={p.averageRating || 0} />
        <span>({p.reviewCount || 0})</span>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
        <div>
          <span className="text-zinc-400 block text-xs">Starting</span>
          <span className="font-semibold text-zinc-900">₹{p.startingPrice}</span>
        </div>
        <div>
          <span className="text-zinc-400 block text-xs">Experience</span>
          <span className="font-semibold text-zinc-900">{p.experience} yrs</span>
        </div>
        <div>
          <span className="text-zinc-400 block text-xs">Distance</span>
          <span className="font-semibold text-zinc-900">
            {p.distanceKm != null ? `${p.distanceKm} km` : "—"}
          </span>
        </div>
      </div>

      {p.description && (
        <p className="mt-3 text-sm text-zinc-500 line-clamp-2">{p.description}</p>
      )}

      <div className="mt-4 flex gap-2">
        <Link
          to={`/providers/${p._id}`}
          className="flex-1 text-center px-4 py-2 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          View Profile
        </Link>
        <Link
          to={`/providers/${p._id}?book=1`}
          className="flex-1 text-center px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
        >
          Book Now
        </Link>
      </div>
    </div>
  );
}
