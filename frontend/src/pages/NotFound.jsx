import { Link } from "react-router-dom";
import { SEO_CATEGORIES } from "../data/seoData.js";
import { usePageTitle } from "../components/UX.jsx";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <div className="max-w-3xl mx-auto px-4 py-24 text-center">
      <div className="text-6xl mb-4">🧭</div>
      <p className="font-mono text-xs uppercase tracking-widest text-brand-600">404</p>
      <h1 className="mt-2 text-3xl md:text-4xl font-display font-medium tracking-tight text-zinc-900">
        This page went off the map
      </h1>
      <p className="text-zinc-500 mt-3">The link may be old or mistyped. Here's where people usually go:</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {SEO_CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            to={`/${c.slug}`}
            className="px-4 py-2 rounded-full border border-zinc-200 bg-white text-sm hover:border-brand-300 hover:text-brand-700 transition-all"
          >
            {c.emoji} {c.name}
          </Link>
        ))}
      </div>
      <Link to="/" className="inline-block mt-8 px-7 py-3 rounded-full bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 transition-colors">
        ← Back to home
      </Link>
    </div>
  );
}
