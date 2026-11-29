// Preset locations around Ahmedabad (no Maps API needed for MVP)
export const AREAS = [
  { name: "Ahmedabad (center)", lat: 23.0225, lng: 72.5714 },
  { name: "Navrangpura", lat: 23.0362, lng: 72.559 },
  { name: "Satellite", lat: 23.0276, lng: 72.5099 },
  { name: "Maninagar", lat: 23.0017, lng: 72.6027 },
  { name: "Bopal", lat: 23.0297, lng: 72.465 },
  { name: "Vastrapur", lat: 23.0365, lng: 72.5331 },
  { name: "Paldi", lat: 23.0204, lng: 72.5776 },
  { name: "Thaltej", lat: 23.0453, lng: 72.5093 },
  { name: "CG Road", lat: 23.0339, lng: 72.5639 },
];

// Match free text like "near Navrangpura" to a known area
export const findArea = (text) => {
  const t = String(text || "").toLowerCase().trim();
  if (!t) return null;
  return (
    AREAS.find((a) => t.includes(a.name.toLowerCase())) ||
    AREAS.find((a) => a.name.toLowerCase().includes(t))
  );
};

// Closest known area to coordinates (haversine, km)
export const nearestArea = (lat, lng) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  let best = null;
  let bestD = Infinity;
  for (const a of AREAS) {
    const dLat = toRad(a.lat - lat);
    const dLng = toRad(a.lng - lng);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) * Math.cos(toRad(a.lat)) * Math.sin(dLng / 2) ** 2;
    const d = 2 * R * Math.asin(Math.sqrt(h));
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return { area: best, distanceKm: bestD };
};

// Reverse geocode GPS coordinates to a readable place name.
// Uses BigDataCloud's free client API (no key required).
// Returns { name, matchedArea } — matchedArea is a known AREAS entry when the
// detected locality matches one, so preset behavior still works.
export const reverseGeocode = async (lat, lng) => {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) throw new Error("geocode failed");
    const data = await res.json();
    const candidates = [
      data.locality,
      data.city,
      data.principalSubdivision,
      data.localityInfo?.administrative?.map((x) => x.name)?.reverse() || [],
    ]
      .flat()
      .filter(Boolean);

    for (const name of candidates) {
      const hit = findArea(name);
      if (hit) return { name: hit.name, matchedArea: hit };
    }

    const fallback =
      data.locality || data.city || data.principalSubdivision || "My location";
    return { name: fallback, matchedArea: null };
  } catch {
    const { area } = nearestArea(lat, lng);
    return { name: area?.name || "My location", matchedArea: area };
  }
};

// Promise-based GPS position
export const getPosition = (opts = {}) =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser"));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 60000,
      ...opts,
    });
  });
