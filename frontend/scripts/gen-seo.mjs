// Build-time SEO prerenderer.
// Clones the BUILT dist/index.html into static pages for every category × city
// landing page, with real titles/descriptions/canonical/JSON-LD per page —
// so crawlers get full SEO without executing JS, while humans still get the SPA:
//   dist/electrician-in-mumbai/index.html → served at /electrician-in-mumbai
//   dist/sitemap.xml, dist/robots.txt
// Vercel serves static files BEFORE the SPA rewrite, so these win for bots.
// Run: npm run build   (which runs: vite build && node scripts/gen-seo.mjs)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SEO_CATEGORIES,
  SEO_CITIES,
  allSeoPaths,
  parseSeoSlug,
  introFor,
  faqsFor,
  areasFor,
  seoTitleFor,
  seoDescFor,
} from "../src/data/seoData.js";
import { BLOG_POSTS } from "../src/data/blog.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, "..", "dist");
const SITE = "https://localfix-b6vh.vercel.app";

const built = fs.readFileSync(path.join(DIST, "index.html"), "utf-8");
if (!built.includes("<div id=\"root\">")) {
  console.error("dist/index.html not found — run `vite build` first");
  process.exit(1);
}

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const pageHtml = (category, city) => {
  const cityPath = city ? city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "";
  const slugPath = city ? `${category.slug}-in-${cityPath}` : category.slug;
  const title = escapeHtml(seoTitleFor(category, city));
  const desc = escapeHtml(seoDescFor(category, city));
  const intro = escapeHtml(introFor(category, city));
  const faqs = faqsFor(category, city);
  const h1 = escapeHtml(city ? `${category.plural} in ${city.name}` : `${category.name} Near You`);

  const jsonLd = {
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
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          city && { "@type": "ListItem", position: 2, name: category.plural, item: `${SITE}/${category.slug}` },
          { "@type": "ListItem", position: city ? 3 : 2, name: `${category.plural} ${city ? `in ${city.name}` : ""}`.trim(), item: `${SITE}/${slugPath}` },
        ].filter(Boolean),
      },
    ],
  };

  const headExtras = `
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${SITE}/${slugPath}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:image" content="${SITE}/og/${slugPath}.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="${SITE}/${slugPath}" />
  ${city ? `<meta name="geo.position" content="${city.lat};${city.lng}" />
  <meta name="ICBM" content="${city.lat}, ${city.lng}" />
  <meta name="geo.placename" content="${city.name}" />` : ""}
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`.trimStart();

  const noscriptBody = `
<h1>${h1}</h1>
<p>${intro}</p>
${city ? `<p><strong>Serving areas across ${city.name}:</strong> ${areasFor(city).join(", ")} and nearby localities.</p>` : ""}
<h2>Frequently asked questions</h2>
${faqs.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join("\n")}
<p><a href="/">Browse all GlobalFix services</a></p>`;

  return built
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"/, `<meta name="description" content="${desc}"`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"/, `<meta property="og:image" content="${SITE}/og/${slugPath}.png"`)
    .replace("</title>", `</title>${headExtras}`)
    .replace('<div id="root"></div>', `<div id="root"></div>\n  <noscript><div style="font-family:sans-serif;max-width:680px;margin:48px auto;padding:0 20px;line-height:1.6">${noscriptBody}</div></noscript>`);
};

const blogPageHtml = (post) => {
  const title = escapeHtml(`${post.title} | GlobalFix Blog`);
  const desc = escapeHtml(post.description);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: "GlobalFix" },
    publisher: { "@type": "Organization", name: "GlobalFix" },
    mainEntityOfPage: `${SITE}/blog/${post.slug}`,
  };
  const headExtras = `
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${SITE}/blog/${post.slug}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:image" content="${SITE}/og-image.png" />
  <meta property="og:url" content="${SITE}/blog/${post.slug}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`.trimStart();

  const noscriptBody = `
<h1>${escapeHtml(post.title)}</h1>
<p>${escapeHtml(post.description)}</p>
${post.sections.map((s) => `<h2>${escapeHtml(s.h2)}</h2>`).join("\n")}
<p><a href="/blog">Read all GlobalFix guides</a></p>`;

  return built
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"/, `<meta name="description" content="${desc}"`)
    .replace("</title>", `</title>${headExtras}`)
    .replace('<div id="root"></div>', `<div id="root"></div>\n  <noscript><div style="font-family:sans-serif;max-width:680px;margin:48px auto;padding:0 20px;line-height:1.6">${noscriptBody}</div></noscript>`);
};

let count = 0;
for (const p of allSeoPaths()) {
  const m = parseSeoSlug(p);
  const dir = path.join(DIST, p);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), pageHtml(m.category, m.city));
  count++;
}
// Blog pages
fs.mkdirSync(path.join(DIST, "blog"), { recursive: true });
fs.writeFileSync(path.join(DIST, "blog", "index.html"), built);
let blogCount = 1;
for (const post of BLOG_POSTS) {
  const dir = path.join(DIST, "blog", post.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), blogPageHtml(post));
  blogCount++;
}
console.log(`prerendered ${count} SEO pages + ${blogCount} blog pages → dist/`);

// ── Sitemap ──
const urls = [
  { loc: `${SITE}/`, priority: "1.0" },
  { loc: `${SITE}/search`, priority: "0.8" },
  { loc: `${SITE}/blog`, priority: "0.8" },
  ...SEO_CATEGORIES.map((c) => ({ loc: `${SITE}/${c.slug}`, priority: "0.9" })),
  ...SEO_CATEGORIES.flatMap((c) =>
    SEO_CITIES.map((city) => ({
      loc: `${SITE}/${c.slug}-in-${city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      priority: "0.7",
    }))
  ),
  ...BLOG_POSTS.map((p) => ({ loc: `${SITE}/blog/${p.slug}`, priority: "0.6" })),
];
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`)
    .join("\n")}\n</urlset>\n`
);
console.log(`sitemap.xml with ${urls.length} URLs`);

fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log("robots.txt written");
