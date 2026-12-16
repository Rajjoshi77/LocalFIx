// Launch-offer marketing cards for WhatsApp groups / Instagram → marketing/
// Run: node scripts/make-offer.mjs   (regenerate after changing offer text)
import sharp from "sharp";
import fs from "fs";
import path from "path";

const mark = fs.readFileSync("public/logo.svg", "utf-8");
const markB64 = Buffer.from(mark).toString("base64");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const OFFER = {
  title: "Flat \u20b9100 OFF",
  subtitle: "your first booking",
  code: "WELCOME100",
  hook: "Verified electricians, plumbers, AC techs & cleaners",
  trust: "ID verified \u00b7 Pay after the job \u00b7 Live tracking",
  site: "localfix-b6vh.vercel.app",
};

const base = (W, H, scale) => `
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
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#2563EB" flood-opacity="0.5"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g fill="#1E2C4F">
    ${Array.from({ length: Math.ceil(H / 70) + 1 }, (_, r) =>
      Array.from({ length: Math.ceil(W / 80) + 1 }, (_, c) => `<circle cx="${40 + c * 80}" cy="${40 + r * 70}" r="2.2"/>`).join("")
    ).join("")}
  </g>
  <image href="data:image/svg+xml;base64,${markB64}" x="${96 * scale}" y="${80 * scale}" width="${150 * scale}" height="${150 * scale}" filter="url(#glow)"/>`;

const svgSquare = (W = 1080, H = 1080) => {
  const s = W / 1080;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${base(W, H, s * 0.9)}
  <g font-family="Segoe UI, Arial, sans-serif">
    <text x="${96 * s}" y="${370 * s}" font-size="${46 * s}" font-weight="700" fill="#4C9DF8" letter-spacing="${8 * s}">LAUNCH OFFER</text>
    <text x="${90 * s}" y="${520 * s}" font-size="${130 * s}" font-weight="800" fill="#FFFFFF" letter-spacing="${-3 * s}">${esc(OFFER.title)}</text>
    <text x="${96 * s}" y="${600 * s}" font-size="${56 * s}" font-weight="600" fill="#A8B8D8">${esc(OFFER.subtitle)}</text>
    <text x="${96 * s}" y="${700 * s}" font-size="${34 * s}" fill="#8CA0BE">${esc(OFFER.hook)}</text>
    <rect x="${92 * s}" y="${770 * s}" width="${470 * s}" height="${96 * s}" rx="${48 * s}" fill="url(#accent)"/>
    <text x="${96 * s + 235 * s}" y="${830 * s}" font-size="${40 * s}" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="${6 * s}">${esc(OFFER.code)}</text>
    <text x="${600 * s}" y="${830 * s}" font-size="${30 * s}" fill="#93A4C3">use code in app</text>
    <text x="${96 * s}" y="${920 * s}" font-size="${30 * s}" fill="#4C9DF8" font-weight="600">${esc(OFFER.trust)}</text>
    <text x="${96 * s}" y="${1000 * s}" font-size="${34 * s}" font-weight="700" fill="#FFFFFF" letter-spacing="${4 * s}">${esc(OFFER.site)}</text>
  </g>
</svg>`;
};

const svgStory = (W = 1080, H = 1920) => {
  const s = W / 1080;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${base(W, H, s)}
  <g font-family="Segoe UI, Arial, sans-serif">
    <text x="${96 * s}" y="${560 * s}" font-size="${50 * s}" font-weight="700" fill="#4C9DF8" letter-spacing="${9 * s}">LAUNCH OFFER</text>
    <text x="${90 * s}" y="${760 * s}" font-size="${150 * s}" font-weight="800" fill="#FFFFFF" letter-spacing="${-3 * s}">${esc(OFFER.title)}</text>
    <text x="${96 * s}" y="${860 * s}" font-size="${62 * s}" font-weight="600" fill="#A8B8D8">${esc(OFFER.subtitle)}</text>
    <text x="${96 * s}" y="${990 * s}" font-size="${38 * s}" fill="#8CA0BE">${esc(OFFER.hook)}</text>
    <text x="${96 * s}" y="${1060 * s}" font-size="${34 * s}" fill="#8CA0BE">\u26a1 Book in 60 seconds \u00b7 \u20b9100 back in your wallet</text>
    <rect x="${92 * s}" y="${1160 * s}" width="${520 * s}" height="${110 * s}" rx="${55 * s}" fill="url(#accent)"/>
    <text x="${96 * s + 260 * s}" y="${1230 * s}" font-size="${46 * s}" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="${7 * s}">${esc(OFFER.code)}</text>
    <text x="${660 * s}" y="${1228 * s}" font-size="${32 * s}" fill="#93A4C3">use in app</text>
    <text x="${96 * s}" y="${1360 * s}" font-size="${34 * s}" fill="#4C9DF8" font-weight="600">${esc(OFFER.trust)}</text>
    <text x="${96 * s}" y="${1500 * s}" font-size="${40 * s}" font-weight="700" fill="#FFFFFF" letter-spacing="${4 * s}">${esc(OFFER.site)}</text>
  </g>
</svg>`;
};

fs.mkdirSync("../marketing", { recursive: true });
await sharp(Buffer.from(svgSquare())).png({ compressionLevel: 9 }).toFile(path.join("../marketing", "offer-whatsapp-instagram.png"));
await sharp(Buffer.from(svgStory())).png({ compressionLevel: 9 }).toFile(path.join("../marketing", "offer-story-1080x1920.png"));
console.log("marketing cards → marketing/offer-whatsapp-instagram.png + offer-story-1080x1920.png");
