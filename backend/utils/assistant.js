// Rule-based service classifier (MVP). Designed to be swapped for an LLM API later
// by keeping the same response shape: { categorySlug, categoryName, confidence, matched }

const KEYWORDS = {
  "electrician": [
    "electric", "fan", "light", "bulb", "wiring", "wire", "switch", "socket",
    "power", "short circuit", "mcb", "inverter", "meter", "electrical", "tube light", "led",
  ],
  "plumber": [
    "leak", "leaking", "tap", "faucet", "pipe", "water", "drain", "drainage",
    "toilet", "bathroom fitting", "flush", "tank", "geyser", "sink", "blocked",
  ],
  "ac-repair": [
    "ac", "a/c", "air conditioner", "air condition", "cooling", "not cooling",
    "cooler", "refrigerat", "gas refill", "compressor", "split ac", "window ac",
  ],
  "home-cleaning": [
    "clean", "cleaning", "dust", "sofa", "carpet", "mattress", "kitchen cleaning",
    "deep clean", "bathroom cleaning", "housekeeping", "sanitize",
  ],
  "carpenter": [
    "door", "wood", "wooden", "furniture", "wardrobe", "cupboard", "hinge",
    "drawer", "table", "chair", "bed repair", "cabinet", "almirah", "lock repair",
  ],
  "painting": [
    "paint", "painting", "wall color", "distemper", "putty", "polish",
    "texture", "waterproofing", "repaint", "primer",
  ],
};

export const classifyService = (text) => {
  const lower = ` ${String(text).toLowerCase()} `;

  let best = null;
  for (const [slug, words] of Object.entries(KEYWORDS)) {
    const matched = words.filter((w) => lower.includes(` ${w} `) || lower.includes(`${w} `) || lower.includes(w));
    if (matched.length === 0) continue;

    const score = matched.length;
    if (!best || score > best.score) {
      best = { slug, score, matched: [...new Set(matched)].slice(0, 4) };
    }
  }

  if (!best || best.score === 0) return null;

  const totalWords = lower.trim().split(/\s+/).length;
  const confidence = Math.min(0.95, 0.45 + best.score * 0.12 + (totalWords > 8 ? 0.05 : 0));

  return {
    categorySlug: best.slug,
    matched: best.matched,
    confidence: Math.round(confidence * 100) / 100,
  };
};
