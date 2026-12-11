// Generates public/og-image.png (1200×630) — the social share card.
// Run: node scripts/make-og.mjs
import sharp from "sharp";
import fs from "fs";

const mark = fs.readFileSync("public/logo.svg", "utf-8");
const markB64 = Buffer.from(mark).toString("base64");

const W = 1200, H = 630;

const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0B1220"/>
      <stop offset="0.55" stop-color="#101B33"/>
      <stop offset="1" stop-color="#16244A"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="14" stdDeviation="22" flood-color="#2563EB" flood-opacity="0.5"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g fill="#1E2C4F">
    ${Array.from({length: 9}, (_, r) =>
      Array.from({length: 15}, (_, c) => `<circle cx="${40 + c * 80}" cy="${40 + r * 70}" r="2.2"/>`).join("")
    ).join("")}
  </g>
  <g filter="url(#glow)">
    <image href="data:image/svg+xml;base64,${markB64}" x="150" y="205" width="220" height="220"/>
  </g>
  <g font-family="Segoe UI, Arial, sans-serif">
    <text x="440" y="300" font-size="104" font-weight="800" fill="#FFFFFF" letter-spacing="-2">Global<tspan fill="#4C9DF8">fix</tspan></text>
    <text x="446" y="360" font-size="30" font-weight="600" fill="#93A4C3" letter-spacing="10">SERVICE PROVIDER</text>
    <text x="442" y="430" font-size="26" fill="#8CA0BE" letter-spacing="1">India's Trusted Professionals — Near You</text>
    <text x="442" y="486" font-size="24" fill="#4C9DF8" letter-spacing="2">Fix  ·  Support  ·  Grow</text>
  </g>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile("public/og-image.png");
const meta = await sharp("public/og-image.png").metadata();
console.log("og-image.png:", meta.width + "x" + meta.height);
