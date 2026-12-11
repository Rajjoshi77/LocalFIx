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

// A short local flavor line + real localities per city — used for unique intro
// copy and crawlable area keywords on each city page.
export const CITY_VIBES = {
  Mumbai: { vibe: "from Colaba to Thane", areas: ["Colaba", "Bandra", "Andheri", "Powai", "Dadar", "Thane", "Vashi", "Borivali"] },
  Delhi: { vibe: "from Dwarka to Rohini", areas: ["Dwarka", "Rohini", "Saket", "Karol Bagh", "Lajpat Nagar", "Mayur Vihar", "Pitampura", "Vasant Kunj"] },
  Bengaluru: { vibe: "from Indiranagar to Whitefield", areas: ["Indiranagar", "Whitefield", "Koramangala", "HSR Layout", "Jayanagar", "Marathahalli", "BTM Layout", "Hebbal"] },
  Hyderabad: { vibe: "from Gachibowli to Banjara Hills", areas: ["Gachibowli", "Banjara Hills", "Jubilee Hills", "Madhapur", "Kukatpally", "Secunderabad", "Ameerpet", "Kondapur"] },
  Chennai: { vibe: "from Adyar to Velachery", areas: ["Adyar", "Velachery", "T Nagar", "Anna Nagar", "OMR", "Tambaram", "Mylapore", "Porur"] },
  Kolkata: { vibe: "from Salt Lake to Behala", areas: ["Salt Lake", "Behala", "New Town", "Garia", "Dum Dum", "Howrah", "Ballygunge", "Alipore"] },
  Pune: { vibe: "from Kothrud to Viman Nagar", areas: ["Kothrud", "Viman Nagar", "Baner", "Hadapsar", "Aundh", "Wakad", "Kharadi", "Hinjewadi"] },
  Ahmedabad: { vibe: "from Navrangpura to Bopal", areas: ["Navrangpura", "Bopal", "Satellite", "Maninagar", "SG Highway", "Chandkheda", "Vastrapur", "Gota"] },
  Jaipur: { vibe: "from Malviya Nagar to Vaishali Nagar", areas: ["Malviya Nagar", "Vaishali Nagar", "Mansarovar", "C-Scheme", "Jagatpura", "Vidhyadhar Nagar", "Ajmer Road"] },
  Surat: { vibe: "from Adajan to Vesu", areas: ["Adajan", "Vesu", "Piplod", "Katargam", "Dumas Road", "Citylight", "Udhna", "Ring Road"] },
  Lucknow: { vibe: "from Gomti Nagar to Alambagh", areas: ["Gomti Nagar", "Alambagh", "Hazratganj", "Indira Nagar", "Chinhat", "Mahanagar", "Ashiyana"] },
  Indore: { vibe: "from Vijay Nagar to Rajwada", areas: ["Vijay Nagar", "Rajwada", "New Palasia", "Sudama Nagar", "Bhawarkuan", "Mahalaxmi Nagar", "Bicholi Mardana"] },
  Nagpur: { vibe: "from Dharampeth to Wardha Road", areas: ["Dharampeth", "Wardha Road", "Sitabuldi", "Manish Nagar", "Trimurti Nagar", "Pratap Nagar", "Jaripatka"] },
  Bhopal: { vibe: "from MP Nagar to Kolar Road", areas: ["MP Nagar", "Kolar Road", "Arera Colony", "Ayodhya Bypass", "Shahpura", "Hoshangabad Road", "Bairagarh"] },
  Patna: { vibe: "from Boring Road to Danapur", areas: ["Boring Road", "Danapur", "Kankarbagh", "Bailey Road", "Rajendra Nagar", "Patliputra", "Buddha Marg"] },
  Kochi: { vibe: "from Kakkanad to Fort Kochi", areas: ["Kakkanad", "Fort Kochi", "Edappally", "Aluva", "Marine Drive", "Vyttila", "Panampilly Nagar", "Tripunithura"] },
  Coimbatore: { vibe: "from RS Puram to Saravanampatti", areas: ["RS Puram", "Saravanampatti", "Gandhipuram", "Peelamedu", "Ukkadam", "Race Course", "Vadavalli"] },
  Chandigarh: { vibe: "from Sector 17 to Zirakpur", areas: ["Sector 17", "Zirakpur", "Panchkula", "Mohali", "Sector 34", "Manimajra", "Sector 22"] },
  Guwahati: { vibe: "from Fancy Bazaar to Sixmile", areas: ["Fancy Bazaar", "Sixmile", "GS Road", "Chandmari", "Maligaon", "Beltola", "Zoo Road"] },
  Bhubaneswar: { vibe: "from Saheed Nagar to Patia", areas: ["Saheed Nagar", "Patia", "Khandagiri", "Jaydev Vihar", "Old Town", "Rasulgarh", "Chandrasekharpur"] },
  Dehradun: { vibe: "from Rajpur Road to Clement Town", areas: ["Rajpur Road", "Clement Town", "Race Course", "ISBT", "Mussoorie Road", "Ballupur", "Chakrata Road"] },
  Visakhapatnam: { vibe: "from MVP Colony to Gajuwaka", areas: ["MVP Colony", "Gajuwaka", "Madhurawada", "Rushikonda", "Siripuram", "Dwaraka Nagar", "NAD Junction"] },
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

/** The city's locality names, e.g. ["Colaba", "Bandra", …] */
export const areasFor = (city) => (city && CITY_VIBES[city.name]?.areas) || [];

const hash = (s) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7);

/** Unique intro paragraph per page (rotates 3 templates by path hash). */
export const introFor = (category, city) => {
  const lower = category.name.toLowerCase();
  const plural = category.plural.toLowerCase();
  const vibe = city ? CITY_VIBES[city.name].vibe : "across India";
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
