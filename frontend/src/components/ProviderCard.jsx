import { Link } from "react-router-dom";

const Stars = ({ rating }) => (
  <span className="text-amber-400 text-sm" title={`${rating} / 5`}>
    {"★".repeat(Math.round(rating))}
    <span className="text-slate-300">{"★".repeat(5 - Math.round(rating))}</span>
    <span className="text-slate-500 ml-1">{rating > 0 ? rating.toFixed(1) : "New"}</span>
  </span>
);

export default function ProviderCard({ provider }) {
  const p = provider;
  const category = p.categories?.[0];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 hover:border-brand-400 hover:shadow-md transition-all flex flex-col">
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 overflow-hidden grid place-items-center text-xl shrink-0">
          {p.photo ? (
            <img src={p.photo} alt={p.businessName} className="w-full h-full object-cover" />
          ) : (
            "🛠️"
          )}
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900 truncate">{p.businessName}</h3>
          <p className="text-sm text-slate-500">
            {category?.name || "Service"}
            {p.userId?.name ? ` · ${p.userId.name}` : ""}
          </p>
        </div>
        {p.availability?.isAvailable && (
          <span className="ml-auto shrink-0 px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
            Available
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3 text-sm text-slate-600">
        <Stars rating={p.averageRating || 0} />
        <span>({p.reviewCount || 0})</span>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
        <div>
          <span className="text-slate-400 block text-xs">Starting</span>
          <span className="font-semibold text-slate-900">₹{p.startingPrice}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-xs">Experience</span>
          <span className="font-semibold text-slate-900">{p.experience} yrs</span>
        </div>
        <div>
          <span className="text-slate-400 block text-xs">Distance</span>
          <span className="font-semibold text-slate-900">
            {p.distanceKm != null ? `${p.distanceKm} km` : "—"}
          </span>
        </div>
      </div>

      {p.description && (
        <p className="mt-3 text-sm text-slate-500 line-clamp-2">{p.description}</p>
      )}

      <div className="mt-4 flex gap-2">
        <Link
          to={`/providers/${p._id}`}
          className="flex-1 text-center px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100"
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
