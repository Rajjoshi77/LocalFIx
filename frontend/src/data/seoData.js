// SEO landing-page data — categories × cities.
// Shared by the runtime <SeoLanding/> page and scripts/gen-seo.mjs (build-time
// prerenderer), so keep this file free of browser-only code.

import { CITIES } from "../utils/locations.js";

export const SEO_CATEGORIES = [
  {
    slug: "electrician",
    name: "Electrician",
    plural: "Electricians",
    blurb: "Electrical repairs, wiring, fans, switchboards and appliance fixes",
    priceFrom: 149,
    priceTo: 999,
    emoji: "⚡",
  },
  {
    slug: "plumber",
    name: "Plumber",
    plural: "Plumbers",
    blurb: "Leakages, taps, pipes, water tanks and bathroom fittings",
    priceFrom: 149,
    priceTo: 999,
    emoji: "💧",
  },
  {
    slug: "ac-repair",
    name: "AC Repair",
    plural: "AC technicians",
    blurb: "AC servicing, gas refill, installation and cooling issues",
    priceFrom: 349,
    priceTo: 1499,
    emoji: "❄️",
  },
  {
    slug: "home-cleaning",
    name: "Home Cleaning",
    plural: "Cleaners",
    blurb: "Deep cleaning, bathroom, kitchen and sofa cleaning",
    priceFrom: 499,
    priceTo: 2499,
    emoji: "✨",
  },
  {
    slug: "carpenter",
    name: "Carpenter",
    plural: "Carpenters",
    blurb: "Furniture repair, door hinges, wardrobes and woodwork",
    priceFrom: 199,
    priceTo: 1499,
    emoji: "🔨",
  },
  {
    slug: "painting",
    name: "Painting",
    plural: "Painters",
    blurb: "Interior and exterior painting, putty, polish and texture work",
    priceFrom: 299,
    priceTo: 4999,
    emoji: "🎨",
  },
];

// A short local flavor line per city, used to make intro copy unique per page.
export const CITY_VIBES = {
  Mumbai: "from Colaba to Thane",
  Delhi: "from Dwarka to Rohini",
  Bengaluru: "from Indiranagar to Whitefield",
  Hyderabad: "from Gachibowli to Banjara Hills",
  Chennai: "from Adyar to Velachery",
  Kolkata: "from Salt Lake to Behala",
  Pune: "from Kothrud to Viman Nagar",
  Ahmedabad: "from Navrangpura to Bopal",
  Jaipur: "from Malviya Nagar to Vaishali Nagar",
  Surat: "from Adajan to Vesu",
  Lucknow: "from Gomti Nagar to Alambagh",
  Indore: "from Vijay Nagar to Rajwada",
  Nagpur: "from Dharampeth to Wardha Road",
  Bhopal: "from MP Nagar to Kolar Road",
  Patna: "from Boring Road to Danapur",
  Kochi: "from Kakkanad to Fort Kochi",
  Coimbatore: "from RS Puram to Saravanampatti",
  Chandigarh: "from Sector 17 to Zirakpur",
  Guwahati: "from Fancy Bazaar to Sixmile",
  Bhubaneswar: "from Saheed Nagar to Patia",
  Dehradun: "from Rajpur Road to Clement Town",
  Visakhapatnam: "from MVP Colony to Gajuwaka",
};

export const SEO_CITIES = CITIES.filter((c) => CITY_VIBES[c.name]);

export const citySlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** All category×city page paths, e.g. "electrician-in-mumbai". */
export const allSeoPaths = () => {
  const paths = [];
  for (const c of SEO_CATEGORIES) {
    paths.push(c.slug); // category-only page
    for (const city of SEO_CITIES) paths.push(`${c.slug}-in-${citySlug(city.name)}`);
  }
  return paths;
};

/**
 * Parse "electrician-in-mumbai" → { category, city }.
 * Category slugs may contain hyphens (ac-repair), so split on the LAST "-in-".
 * Returns null for slugs that aren't a valid page.
 */
export const parseSeoSlug = (slug = "") => {
  const s = slug.replace(/^\/+|\/+$/g, "").toLowerCase();
  const idx = s.lastIndexOf("-in-");
  if (idx > 0) {
    const catSlug = s.slice(0, idx);
    const citySlugPart = s.slice(idx + 4);
    const category = SEO_CATEGORIES.find((c) => c.slug === catSlug);
    const city = SEO_CITIES.find((c) => citySlug(c.name) === citySlugPart);
    if (category && city) return { category, city, isCategoryOnly: false };
  }
  const category = SEO_CATEGORIES.find((c) => c.slug === s);
  if (category) return { category, city: null, isCategoryOnly: true };
  return null;
};

const hash = (s) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7);

/** Unique intro paragraph per page (rotates 3 templates by path hash). */
export const introFor = (category, city) => {
  const lower = category.name.toLowerCase();
  const plural = category.plural.toLowerCase();
  const vibe = city ? CITY_VIBES[city.name] : "across India";
  const where = city ? `in ${city.name}` : "across India";
  const t = hash(category.slug + (city?.name || "")) % 3;
  if (t === 0)
    return `Looking for a reliable ${lower} ${where}? GlobalFix connects you with ID-verified, customer-rated ${plural} ${vibe} — upfront prices from ₹${category.priceFrom} and same-day slots on most bookings.`;
  if (t === 1)
    return `Booking a ${lower} in ${city ? city.name : "your city"} shouldn't take ten phone calls. On GlobalFix you ${vibe === "across India" ? "compare verified professionals" : `compare verified ${plural} ${vibe}`}, see real ratings from completed jobs, and book in under a minute — with prices starting at ₹${category.priceFrom}.`;
  return `Serving ${vibe}, GlobalFix brings you ${category.blurb.toLowerCase()} — done by background-checked professionals. Every job starts with an OTP-verified arrival, and you can track your ${lower} live until the work is finished.`;
};

export const faqsFor = (category, city) => {
  const lower = category.name.toLowerCase();
  const city_ = city ? city.name : "my city";
  return [
    {
      q: `How much does a ${lower} cost in ${city_}?`,
      a: `Most ${lower} jobs in ${city_} start around ₹${category.priceFrom}. Smaller fixes can cost less, while larger projects can go up to ₹${category.priceTo}. You always see the price before you book — no hidden charges.`,
    },
    {
      q: `Are GlobalFix ${category.plural.toLowerCase()} in ${city_} verified?`,
      a: `Yes. Every professional passes government-ID verification before going live on GlobalFix, and their ratings come only from real, completed bookings — not anonymous reviews.`,
    },
    {
      q: `How quickly can a ${lower} reach me in ${city_}?`,
      a: `Most ${category.plural.toLowerCase()} on GlobalFix offer same-day slots. Pick a time that suits you while booking, and you'll get the professional's live location as they head to you.`,
    },
    {
      q: `Is my payment safe?`,
      a: `Pay online (UPI, card or wallet) or in cash after the job is done. Online payments are processed securely through Razorpay, and you get a digital receipt for every booking.`,
    },
  ];
};

export const seoTitleFor = (category, city) =>
  city
    ? `${category.plural} in ${city.name} — Book Verified Pros from ₹${category.priceFrom} | GlobalFix`
    : `${category.name} Near You — Book Verified ${category.plural} Online | GlobalFix`;

export const seoDescFor = (category, city) =>
  city
    ? `Book trusted ${category.plural.toLowerCase()} in ${city.name} from ₹${category.priceFrom}. ID-verified pros, real reviews, OTP-verified visits and live tracking. Same-day slots across ${city.name}.`
    : `Book trusted ${category.plural.toLowerCase()} ${category.blurb.toLowerCase()}. ID-verified pros, real reviews, upfront prices and live tracking across India.`;
