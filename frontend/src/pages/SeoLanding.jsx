/* SEO landing pages: /electrician-in-mumbai, /plumber, /ac-repair-in-delhi …
   Rendered for humans and (at build time) prerendered to static HTML for
   crawlers — see scripts/gen-seo.mjs. */
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import Reveal from "../components/Reveal.jsx";
import ProviderCard from "../components/ProviderCard.jsx";
import {
  parseSeoSlug,
  faqsFor,
  introFor,
  areasFor,
  seoTitleFor,
  seoDescFor,
  SEO_CATEGORIES,
} from "../data/seoData.js";

/* ── Keep <head> in sync when this page mounts ── */
function useSEO({ title, description, canonicalPath, jsonLd, geo, ogImage, noindex = false }) {
  useEffect(() => {
    document.title = title;
    const upsertMeta = (attr, key, content) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };
    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:image", ogImage || "https://localfix-b6vh.vercel.app/og-image.png");
    if (geo) {
      upsertMeta("name", "geo.position", `${geo.lat};${geo.lng}`);
      upsertMeta("name", "ICBM", `${geo.lat}, ${geo.lng}`);
      upsertMeta("name", "geo.placename", geo.name);
    }

    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = `https://localfix-b6vh.vercel.app${canonicalPath}`;

    let ld = document.getElementById("gf-jsonld");
    if (!ld) {
      ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.id = "gf-jsonld";
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify(jsonLd);
  }, [title, description, canonicalPath, jsonLd, geo, noindex]);
}

const articleFor = (name) => (/^[aeiou]/i.test(name) ? "an" : "a");

const TRUST = [
  ["🆔", "ID-verified pros", "Government-ID checked before going live"],
  ["🔐", "OTP-verified start", "Job begins only when your pro arrives"],
  ["📍", "Live tracking", "Watch them on the map, en route to you"],
  ["💰", "Upfront prices", "Know the price before you book"],
];

export default function SeoLanding() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [providers, setProviders] = useState(null);

  const match = parseSeoSlug(pathname);
  const { category, city, isCategoryOnly } = match || {};
  const faqs = match ? faqsFor(category, city) : [];

  /* Live pros for this city + category */
  useEffect(() => {
    if (!match || isCategoryOnly) return setProviders(null);
    setProviders(null);
    const qs = new URLSearchParams({
      lat: String(city.lat),
      lng: String(city.lng),
      radius: "40",
      category: category.slug,
      sort: "rating",
    });
    api
      .get(`/providers?${qs}`)
      .then((res) => setProviders(res.data.providers.slice(0, 6)))
      .catch(() => setProviders([]));
  }, [pathname]); // eslint-disable-line

  useSEO(
    match
      ? {
          title: seoTitleFor(category, city),
          description: seoDescFor(category, city),
          canonicalPath: `/${category.slug}${city ? `-in-${city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""}`,
          ogImage: `https://localfix-b6vh.vercel.app/og/${category.slug}${city ? `-in-${city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""}.png`,
          geo: city ? { name: city.name, lat: city.lat, lng: city.lng } : null,
          jsonLd: {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Service",
                name: `${category.name} ${city ? `in ${city.name}` : "across India"}`,
                serviceType: category.name,
                provider: { "@type": "Organization", name: "GlobalFix" },
                areaServed: city
                  ? { "@type": "City", name: city.name, geo: { "@type": "GeoCoordinates", latitude: city.lat, longitude: city.lng } }
                  : { "@type": "Country", name: "India" },
                offers: {
                  "@type": "Offer",
                  priceCurrency: "INR",
                  price: category.priceFrom,
                  priceSpecification: {
                    "@type": "PriceSpecification",
                    minPrice: category.priceFrom,
                    maxPrice: category.priceTo,
                    priceCurrency: "INR",
                  },
                },
              },
              {
                "@type": "FAQPage",
                mainEntity: faqs.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://localfix-b6vh.vercel.app/" },
                  city && {
                    "@type": "ListItem",
                    position: 2,
                    name: category.plural,
                    item: `https://localfix-b6vh.vercel.app/${category.slug}`,
                  },
                  {
                    "@type": "ListItem",
                    position: city ? 3 : 2,
                    name: `${category.plural} ${city ? `in ${city.name}` : ""}`.trim(),
                  },
                ].filter(Boolean),
              },
            ],
          },
        }
      : { title: "Page not found | GlobalFix", description: "Page not found.", canonicalPath: "/", jsonLd: {}, noindex: true }
  );

  /* Invalid slug → friendly 404 with escape hatches */
  if (!match) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-brand-600">404</p>
        <h1 className="mt-2 text-3xl font-display">We couldn't find that page</h1>
        <p className="text-zinc-500 mt-3">Try one of our services instead:</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {SEO_CATEGORIES.map((c) => (
            <Link key={c.slug} to={`/${c.slug}`} className="px-4 py-2 rounded-full border border-zinc-200 bg-white text-sm hover:border-brand-300">
              {c.emoji} {c.name}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const searchParams = city
    ? `lat=${city.lat}&lng=${city.lng}&area=${encodeURIComponent(city.name)}&category=${category.slug}`
    : `category=${category.slug}`;

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-brand-950 via-brand-900 to-zinc-900 text-white">
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-20">
          <nav className="text-xs text-zinc-400 font-mono mb-6" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            <Link to={`/${category.slug}`} className="hover:text-white">{category.plural}</Link>
            {city && (<><span className="mx-2">/</span><span className="text-zinc-200">{city.name}</span></>)}
          </nav>

          <div className="text-5xl mb-4">{category.emoji}</div>
          <h1 className="text-4xl md:text-6xl font-display font-medium tracking-tight leading-[1.05]">
            {city ? `${category.plural} in ${city.name}` : `${category.name} Near You`}
          </h1>
          <p className="mt-5 text-zinc-300 max-w-2xl text-lg leading-relaxed">{introFor(category, city)}</p>
          {city && (
            <p className="mt-4 text-sm text-zinc-400">
              <span className="text-zinc-300 font-medium">Serving areas across {city.name}:</span>{" "}
              {areasFor(city).join(", ")} and nearby localities.
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => navigate(`/search?${searchParams}`)}
              className="px-7 py-3 rounded-full bg-brand-500 hover:bg-brand-400 text-white font-medium active:scale-[0.97] transition-all shadow-lg shadow-brand-900/40"
            >
              Book {articleFor(category.name)} {category.name.toLowerCase()} {city ? `in ${city.name}` : "now"}
            </button>
            <Link to="/search" className="px-7 py-3 rounded-full border border-white/25 bg-white/10 backdrop-blur font-medium hover:bg-white/20 transition-all">
              Browse all services
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3">
            {TRUST.map(([emoji, t, d]) => (
              <div key={t} className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur">
                <div className="text-xl">{emoji}</div>
                <div className="font-medium text-sm mt-1.5">{t}</div>
                <div className="text-xs text-zinc-400 mt-1">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What's included / pricing guide */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Reveal>
            <div className="h-full bg-white rounded-2xl border border-zinc-200 p-7">
              <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Pricing guide</span>
              <h2 className="font-display text-2xl mt-2">What does it cost?</h2>
              <p className="text-zinc-500 text-sm mt-3">
                {category.name} jobs in {city ? city.name : "India"} typically range from{" "}
                <b className="text-zinc-800">₹{category.priceFrom}</b> for standard visits up to{" "}
                <b className="text-zinc-800">₹{category.priceTo}</b> for bigger projects. Your pro confirms the
                final price before starting — and {category.blurb.toLowerCase()} are all covered.
              </p>
              <div className="mt-5 flex items-center gap-4">
                <div className="flex-1 h-2.5 rounded-full bg-gradient-to-r from-brand-200 via-brand-500 to-brand-700" />
                <span className="font-mono text-xs text-zinc-500 whitespace-nowrap">₹{category.priceFrom}–{category.priceTo}</span>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="h-full bg-white rounded-2xl border border-zinc-200 p-7">
              <span className="text-xs font-mono uppercase tracking-widest text-brand-600">How it works</span>
              <h2 className="font-display text-2xl mt-2">Book in 4 steps</h2>
              <ol className="mt-4 space-y-3 text-sm text-zinc-600">
                {["Pick a slot that suits you", "Get matched with a verified pro nearby", "Track them live and verify their arrival with an OTP", "Pay online or cash after the job is done"].map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold grid place-items-center shrink-0">{i + 1}</span>
                    <span className="pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Live providers in this city */}
      {!isCategoryOnly && (
        <section className="max-w-6xl mx-auto px-4 pb-16">
          <Reveal className="text-center">
            <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Available now</span>
            <h2 className="mt-2 text-3xl md:text-4xl font-display font-medium tracking-tight">
              Top {category.plural} in {city.name}
            </h2>
          </Reveal>
          <div className="mt-8">
            {providers === null ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[...Array(3)].map((_, i) => <div key={i} className="h-64 rounded-2xl bg-zinc-200 animate-pulse" />)}
              </div>
            ) : providers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {providers.map((p, i) => (
                  <Reveal key={p._id} delay={i * 80}><ProviderCard provider={p} /></Reveal>
                ))}
              </div>
            ) : (
              <div className="max-w-xl mx-auto text-center bg-white rounded-2xl border border-zinc-200 p-8">
                <span className="text-3xl">🚀</span>
                <h3 className="font-display text-lg mt-2">Be the first {articleFor(category.name)} {category.name.toLowerCase()} on GlobalFix in {city.name}!</h3>
                <p className="text-sm text-zinc-500 mt-2">We just launched here — professionals who join now get priority placement and zero platform fees for the first month.</p>
                <button onClick={() => navigate("/register")} className="mt-5 px-6 py-2.5 rounded-full bg-brand-600 text-white text-sm font-medium hover:bg-brand-500 transition-all">
                  Register as a professional
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="bg-white border-y border-zinc-100">
        <div className="max-w-3xl mx-auto px-4 py-16">
          <Reveal className="text-center">
            <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Good to know</span>
            <h2 className="mt-2 text-3xl md:text-4xl font-display font-medium tracking-tight">
              Frequently asked questions
            </h2>
          </Reveal>
          <div className="mt-8 space-y-3">
            {faqs.map((f, i) => (
              <Reveal key={i} delay={i * 60}>
                <details className="group rounded-xl border border-zinc-200 bg-paper overflow-hidden">
                  <summary className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer font-medium text-sm text-zinc-800">
                    {f.q}
                    <span className="text-brand-600 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
                  </summary>
                  <p className="px-5 pb-5 text-sm text-zinc-600 leading-relaxed">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Other services */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <h2 className="text-center font-display text-2xl">Explore other services</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {SEO_CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
            <Link
              key={c.slug}
              to={city ? `/${c.slug}-in-${city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : `/${c.slug}`}
              className="px-4 py-2 rounded-full border border-zinc-200 bg-white text-sm hover:border-brand-300 hover:text-brand-700 transition-all"
            >
              {c.emoji} {c.plural} {city ? `in ${city.name}` : ""}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
