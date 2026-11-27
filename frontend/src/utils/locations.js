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
