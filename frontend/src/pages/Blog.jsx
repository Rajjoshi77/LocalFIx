import { Link } from "react-router-dom";
import { BLOG_POSTS } from "../data/blog.js";
import { usePageTitle } from "../components/UX.jsx";
import Reveal from "../components/Reveal.jsx";

const fmtDate = (d) =>
  new Date(d + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export default function Blog() {
  usePageTitle("Home Service Guides");
  const [featured, ...rest] = BLOG_POSTS;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">GlobalFix blog</span>
        <h1 className="text-4xl md:text-5xl font-display font-medium tracking-tight text-zinc-900 mt-2">
          Home service guides
        </h1>
        <p className="text-zinc-500 mt-3 max-w-xl">
          Honest prices, maintenance checklists and buying advice from the verified professionals
          on GlobalFix — so you know what fair looks like before you book.
        </p>
      </Reveal>

      {/* Featured */}
      <Reveal delay={100}>
        <Link
          to={`/blog/${featured.slug}`}
          className="group mt-8 block bg-white rounded-2xl border border-zinc-200 p-7 md:p-9 hover:border-brand-300 hover:shadow-lg transition-all"
        >
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-3">
            <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-100 font-medium">
              {featured.tag}
            </span>
            <span>{fmtDate(featured.date)}</span>
            <span>· {featured.readTime} min read</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-display font-medium tracking-tight text-zinc-900 group-hover:text-brand-700 transition-colors">
            {featured.title}
          </h2>
          <p className="text-zinc-500 mt-3 leading-relaxed max-w-2xl">{featured.description}</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm text-brand-600 font-medium">
            Read guide
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </span>
        </Link>
      </Reveal>

      {/* Grid */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rest.map((p, i) => (
          <Reveal key={p.slug} delay={i * 60}>
            <Link
              to={`/blog/${p.slug}`}
              className="group h-full flex flex-col bg-white rounded-2xl border border-zinc-200 p-6 hover:border-brand-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-2 text-xs text-zinc-400 mb-3">
                <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-100 font-medium">
                  {p.tag}
                </span>
                <span>{p.readTime} min</span>
              </div>
              <h3 className="font-semibold text-zinc-900 leading-snug group-hover:text-brand-700 transition-colors">
                {p.title}
              </h3>
              <p className="text-sm text-zinc-500 mt-2 leading-relaxed line-clamp-3 flex-1">{p.description}</p>
              <span className="text-xs text-zinc-400 mt-4">{fmtDate(p.date)}</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
