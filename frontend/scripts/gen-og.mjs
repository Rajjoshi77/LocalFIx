// Generates a unique 1200×630 OG card per SEO page → public/og/<slug>.png
// Runs automatically as part of `npm run build` (before vite build copies public/).
import sharp from "sharp";
import fs from "fs";
import path from "path";
import { allSeoPaths, parseSeoSlug } from "../src/data/seoData.js";

const mark = fs.readFileSync("public/logo.svg", "utf-8");
const markB64 = Buffer.from(mark).toString("base64");

const W = 1200, H = 630;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Shrink font size to fit long titles
const titleSize = (t) => (t.length > 26 ? 76 : t.length > 20 ? 88 : 100);

const svgFor = ({ eyebrow, title, sub, pills }) => `
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0B1220"/>
      <stop offset="0.55" stop-color="#101B33"/>
      <stop offset="1" stop-color="#16244A"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#1D4ED8"/>
      <stop offset="0.5" stop-color="#2F7FE8"/>
      <stop offset="1" stop-color="#60A5FA"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="#2563EB" flood-opacity="0.45"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g fill="#1E2C4F">
    ${Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 15 }, (_, c) => `<circle cx="${40 + c * 80}" cy="${40 + r * 70}" r="2.2"/>`).join("")
    ).join("")}
  </g>
  <rect x="96" y="150" width="160" height="6" rx="3" fill="url(#accent)"/>
  <image href="data:image/svg+xml;base64,${markB64}" x="96" y="196" width="120" height="120" filter="url(#glow)"/>
  <g font-family="Segoe UI, Arial, sans-serif">
    <text x="96" y="132" font-size="26" font-weight="700" fill="#4C9DF8" letter-spacing="8">${esc(eyebrow)}</text>
    <text x="96" y="400" font-size="${titleSize(title)}" font-weight="800" fill="#FFFFFF" letter-spacing="-1.5">${esc(title)}</text>
    <text x="98" y="462" font-size="32" fill="#A8B8D8" letter-spacing="0.5">${esc(sub)}</text>
    <g font-size="24" font-weight="600" fill="#4C9DF8" letter-spacing="1">
      ${pills.map((p, i) => `<text x="${98 + i * 290}" y="545">${esc(p)}</text>`).join("")}
    </g>
    <g font-size="22" font-weight="700" fill="#93A4C3" letter-spacing="6">
      <text x="96" y="600">GLOBALFIX.IN</text>
    </g>
    <g font-size="22" fill="#5A6E96" letter-spacing="1">
      <text x="1030" y="600">22+ cities</text>
    </g>
  </g>
</svg>`;

const cat = (m) => ({
  eyebrow: `${m.category.emoji} GLOBALFIX · ${m.category.name.toUpperCase()}`,
  title: m.city ? `${m.category.name} in ${m.city.name}` : `${m.category.name} Services`,
  sub: m.city
    ? `Verified professionals across ${m.city.name}, at your door`
    : "Verified professionals across India, at your door",
  pills: [
    `From ₹${m.category.priceFrom}`,
    "🆔 ID verified",
    "⚡ OTP + live tracking",
  ],
});

fs.mkdirSync("public/og", { recursive: true });
let n = 0;
for (const p of allSeoPaths()) {
  const m = parseSeoSlug(p);
  if (!m) continue;
  const out = path.join("public/og", `${p}.png`);
  await sharp(Buffer.from(svgFor(cat(m)))).png({ compressionLevel: 9 }).toFile(out);
  n++;
}
console.log(`og cards: ${n} images → public/og/`);
