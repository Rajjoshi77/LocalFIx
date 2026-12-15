import { Link, useParams } from "react-router-dom";
import { useEffect } from "react";
import { BLOG_POSTS, getPost } from "../data/blog.js";
import { usePageTitle } from "../components/UX.jsx";
import { parseSeoSlug } from "../data/seoData.js";
import { shareOnWhatsApp } from "../utils/share.js";

const fmtDate = (d) =>
  new Date(d + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export default function BlogPost() {
  const { slug } = useParams();
  const post = getPost(slug);

  // Document head (title/description/canonical/JSON-LD)
  usePageTitle(post ? `${post.title} — Blog` : "Blog");
  useEffect_head(post);

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-brand-600">404</p>
        <h1 className="mt-2 text-3xl font-display font-medium text-zinc-900">Article not found</h1>
        <Link to="/blog" className="inline-block mt-6 px-6 py-2.5 rounded-full bg-zinc-900 text-white text-sm">
          ← All guides
        </Link>
      </div>
    );
  }

  const related = post.related
    .map((p) => parseSeoSlug(p))
    .filter(Boolean);

  return (
    <article className="max-w-3xl mx-auto px-4 py-10">
      <nav className="text-xs text-zinc-400 font-mono mb-6" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-600">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/blog" className="hover:text-brand-600">Blog</Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-600">{post.tag}</span>
      </nav>

      <div className="flex items-center gap-2 text-xs text-zinc-400 mb-3">
        <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-100 font-medium">
          {post.tag}
        </span>
        <span>{fmtDate(post.date)}</span>
        <span>· {post.readTime} min read</span>
      </div>

      <h1 className="text-3xl md:text-4xl font-display font-medium tracking-tight text-zinc-900 leading-tight">
        {post.title}
      </h1>
      <p className="text-zinc-500 mt-4 text-lg leading-relaxed">{post.description}</p>

      <div className="mt-8 space-y-8">
        {post.sections.map((s, i) => (
          <section key={i}>
            <h2 className="text-xl md:text-2xl font-display font-medium text-zinc-900">{s.h2}</h2>
            {s.paras.map((t, j) => (
              <p key={j} className="mt-3 text-zinc-600 leading-relaxed">{t}</p>
            ))}
          </section>
        ))}
      </div>

      {/* CTA — related service pages */}
      {related.length > 0 && (
        <div className="mt-10 rounded-2xl bg-brand-950 text-white p-7">
          <p className="text-xs font-mono uppercase tracking-widest text-brand-300">Need help with this?</p>
          <h2 className="text-xl font-display font-medium mt-2">Book a verified professional</h2>
          <p className="text-zinc-300 text-sm mt-2">ID-verified, upfront prices, OTP-verified visits.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {related.map((m) => (
              <Link
                key={m.category.slug + (m.city?.name || "")}
                to={`/${m.category.slug}${m.city ? `-in-${m.city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""}`}
                className="px-4 py-2 rounded-full bg-white/10 border border-white/20 text-sm hover:bg-white/20 transition-colors"
              >
                {m.category.emoji} {m.category.name} {m.city ? `in ${m.city.name}` : ""}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Share */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">Share this guide</span>
        <button
          onClick={() =>
            shareOnWhatsApp(
              `${post.title} — a quick, useful read from GlobalFix:
${window.location.origin}/blog/${post.slug}`
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25D366] text-white text-sm font-medium hover:bg-[#1fb857] active:scale-[0.97] transition-all"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.11 3.22 5.1 4.51.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35ZM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.82 9.82 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.88-9.9 9.86Zm8.42-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.44h.01c6.55 0 11.89-5.33 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41Z"/></svg>
          WhatsApp
        </button>
      </div>

      {/* More guides */}
      <div className="mt-10 pt-8 border-t border-zinc-200">
        <h2 className="font-semibold text-zinc-900">More guides</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 4).map((p) => (
            <Link key={p.slug} to={`/blog/${p.slug}`} className="group text-sm">
              <span className="font-medium text-zinc-800 group-hover:text-brand-700 transition-colors">{p.title}</span>
              <span className="block text-xs text-zinc-400 mt-1">{p.readTime} min read</span>
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
}

/* Keeps <head> in sync (separate to keep the component readable) */
function useEffect_head(post) {
  useEffect(() => {
    if (!post) return;
    document.title = `${post.title} | GlobalFix Blog`;
    const upsert = (sel, attrs, content) => {
      let el = document.head.querySelector(sel);
      if (!el) {
        el = document.createElement("meta");
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };
    upsert('meta[name="description"]', { name: "description" }, post.description);
    upsert('meta[property="og:title"]', { property: "og:title" }, post.title);
    upsert('meta[property="og:description"]', { property: "og:description" }, post.description);

    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = `https://localfix-b6vh.vercel.app/blog/${post.slug}`;

    let ld = document.getElementById("gf-jsonld");
    if (!ld) {
      ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.id = "gf-jsonld";
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      author: { "@type": "Organization", name: "GlobalFix" },
      publisher: { "@type": "Organization", name: "GlobalFix" },
      mainEntityOfPage: `https://localfix-b6vh.vercel.app/blog/${post.slug}`,
    });
  }, [post?.slug]);
}
