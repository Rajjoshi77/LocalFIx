import { Link, useParams } from "react-router-dom";
import { useEffect } from "react";
import { BLOG_POSTS, getPost } from "../data/blog.js";
import { usePageTitle } from "../components/UX.jsx";
import { parseSeoSlug } from "../data/seoData.js";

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
