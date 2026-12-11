// Forward geocoding for customer addresses (no API key needed).
// Uses OpenStreetMap Nominatim with a proper User-Agent (their usage policy).
// Best-effort: returns null on any failure so booking creation never breaks.

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

const cache = new Map(); // simple TTL cache to stay polite to Nominatim
const TTL = 1000 * 60 * 60 * 24; // 24h

export const geocodeAddress = async (address, city = "") => {
  const key = `${address}|${city}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  try {
    const q = [address, city, "India"].filter(Boolean).join(", ");
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(
      q
    )}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "GlobalFix/1.0 (globalfix-demo-app)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error("geocode failed");
    const data = await res.json();
    const value =
      Array.isArray(data) && data.length > 0
        ? {
            lat: parseFloat(data[0].lat),
            lng: parseFloat(data[0].lon),
            label: data[0].display_name?.split(",").slice(0, 2).join(", ") || address,
          }
        : null;
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch {
    cache.set(key, { at: Date.now(), value: null });
    return null;
  }
};

export { haversineKm };
