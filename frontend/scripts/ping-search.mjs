// Pings search engines about updated pages after a deploy.
// - IndexNow (Bing, Yandex, Seznam): instant crawl requests — needs the key
//   file in public/, which is deployed with the site.
// - Google: no ping API exists any more; the sitemap is discovered via
//   robots.txt + Search Console. This script just reminds you of that URL.
// Run AFTER a deploy is live:  npm run seo:ping
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE = "https://localfix-b6vh.vercel.app";
const HOST = "localfix-b6vh.vercel.app";
const KEY_FILE = path.join(__dirname, "..", "public", "indexnow-key.txt");

// Stable key — regenerate only if you delete the file
let key = fs.readFileSync(KEY_FILE, "utf-8").trim();
if (!key) {
  key = crypto.randomUUID().replace(/-/g, "");
  fs.writeFileSync(KEY_FILE, key);
  console.log("generated IndexNow key:", key);
}

const urls = [`${SITE}/`, `${SITE}/search`];
const { SEO_CATEGORIES, SEO_CITIES } = await import("../src/data/seoData.js");
for (const c of SEO_CATEGORIES) {
  urls.push(`${SITE}/${c.slug}`);
  for (const city of SEO_CITIES) urls.push(`${SITE}/${c.slug}-in-${city.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key, urlList: urls }),
});
console.log(`IndexNow: ${res.status} ${res.ok ? "accepted" : "failed"} — ${urls.length} URLs submitted for Bing/Yandex`);
console.log(`Google: no ping API — submit ${SITE}/sitemap.xml in Search Console (https://search.google.com/search-console)`);
