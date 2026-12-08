// Pan-India location engine — no Maps API needed.
// Major-city presets for quick picking + free-text resolution for ANY Indian
// town via Open-Meteo's free geocoding API + BigDataCloud reverse geocoding.

export const CITIES = [
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Delhi", lat: 28.6139, lng: 77.209 },
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { name: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Ahmedabad", lat: 23.0225, lng: 72.5714 },
  { name: "Jaipur", lat: 26.9124, lng: 75.7873 },
  { name: "Surat", lat: 21.1702, lng: 72.8311 },
  { name: "Lucknow", lat: 26.8467, lng: 80.9462 },
  { name: "Indore", lat: 22.7196, lng: 75.8577 },
  { name: "Nagpur", lat: 21.1458, lng: 79.0882 },
  { name: "Bhopal", lat: 23.2599, lng: 77.4126 },
  { name: "Patna", lat: 25.5941, lng: 85.1376 },
  { name: "Kochi", lat: 9.9312, lng: 76.2673 },
  { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
  { name: "Chandigarh", lat: 30.7333, lng: 76.7794 },
  { name: "Guwahati", lat: 26.1445, lng: 91.7362 },
  { name: "Bhubaneswar", lat: 20.2961, lng: 85.8245 },
  { name: "Dehradun", lat: 30.3165, lng: 78.0322 },
  { name: "Visakhapatnam", lat: 17.6868, lng: 83.2185 },
];

// Backward-compatible alias (some pages import AREAS)
export const AREAS = CITIES;

const CITY_KEY = "lf_city";

export const saveCity = (city) => {
  try {
    localStorage.setItem(CITY_KEY, JSON.stringify(city));
  } catch {}
};

export const loadCity = () => {
  try {
    const raw = localStorage.getItem(CITY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// Match free text like "near Pune" to a known city
export const findArea = (text) => {
  const t = String(text || "").toLowerCase().trim();
  if (!t) return null;
  return (
    CITIES.find((a) => t.includes(a.name.toLowerCase())) ||
    CITIES.find((a) => a.name.toLowerCase().includes(t))
  );
};

// Resolve ANY Indian town/city text via Open-Meteo's free geocoding API.
// Returns { name, lat, lng } or null. Falls back to the preset city list.
export const resolveCityText = async (text) => {
  const preset = findArea(text);
  if (preset) return { name: preset.name, lat: preset.lat, lng: preset.lng };
  const q = String(text || "").trim();
  if (!q) return null;
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json&countryCode=IN`
    );
    if (!res.ok) throw new Error("geocode failed");
    const data = await res.json();
    const hit = data?.results?.[0];
    if (!hit) return null;
    return {
      name: hit.name,
      lat: hit.latitude,
      lng: hit.longitude,
      region: hit.admin1,
    };
  } catch {
    return null;
  }
};

// Closest known city to coordinates (haversine, km)
export const nearestArea = (lat, lng) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  let best = null;
  let bestD = Infinity;
  for (const a of CITIES) {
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
// Returns { name, matchedArea } — matchedArea is a known CITIES entry when the
// detected city matches one, so preset behavior still works.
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
    ].filter(Boolean);
    const name = candidates[0] || "Current location";
    const match = nearestArea(lat, lng);
    const matchedArea =
      match.area && match.distanceKm < 40 ? match.area : null;
    return { name: matchedArea ? matchedArea.name : name, matchedArea };
  } catch {
    return { name: "Current location", matchedArea: null };
  }
};

export const getPosition = (opts = {}) =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation not supported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 60000,
      ...opts,
    });
  });

// Smart default location for first paint:
//   1. previously chosen city (localStorage)
//   2. browser geolocation → nearest known city
//   3. null (caller shows the city picker)
export const getSmartLocation = async () => {
  const stored = loadCity();
  if (stored?.lat) return stored;
  try {
    const pos = await getPosition({ timeout: 5000 });
    const { area, distanceKm } = nearestArea(
      pos.coords.latitude,
      pos.coords.longitude
    );
    if (area && distanceKm < 150) {
      const city = { name: area.name, lat: area.lat, lng: area.lng };
      saveCity(city);
      return city;
    }
    // real coords outside preset cities — still usable
    return {
      name: "Your location",
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
    };
  } catch {
    return null;
  }
};
