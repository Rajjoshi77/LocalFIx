import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { usePageTitle } from "../components/UX.jsx";
import api, { getErrorMessage } from "../services/api";
import Reveal from "../components/Reveal.jsx";
import ProviderCard from "../components/ProviderCard";
import { AREAS, getPosition, reverseGeocode, loadCity, saveCity } from "../utils/locations.js";
import { SEO_CATEGORIES } from "../data/seoData.js";

const CATEGORY_EMOJI = Object.fromEntries(SEO_CATEGORIES.map((c) => [c.slug, c.emoji]));

function FilterChip({ label, onClear }) {
  return (
    <span className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-xs font-medium text-brand-700">
      {label}
      <button onClick={onClear} className="w-4 h-4 rounded-full bg-brand-200/60 hover:bg-brand-300 grid place-items-center transition-colors" aria-label={`Remove ${label} filter`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-2.5 h-2.5"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </span>
  );
}

export default function Search() {
  usePageTitle("Search services");
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState("");
  const [geoStatus, setGeoStatus] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const category = searchParams.get("category") || "";
  const saved = loadCity();
  const lat = searchParams.get("lat") || saved?.lat || AREAS[0].lat;
  const lng = searchParams.get("lng") || saved?.lng || AREAS[0].lng;
  const areaName = searchParams.get("area") || saved?.name || AREAS[0].name;
  const radius = searchParams.get("radius") || "25";
  const minRating = searchParams.get("minRating") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "smart";

  // Batched update: pass { key: value }; "" or null removes the key
  const setParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value === "" || value == null) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };
  const setParam = (key, value) => setParams({ [key]: value });

  const hasFilters =
    !!category || !!minRating || !!maxPrice || sort !== "smart" || radius !== "25";

  const resetFilters = () => {
    const next = new URLSearchParams({ lat, lng, area: areaName });
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    api.get("/services").then((res) => setCategories(res.data.categories));
  }, []);

  const fetchResults = useCallback(async () => {
    setError("");
    setProviders(null);
    try {
      const qs = new URLSearchParams({ lat, lng, radius, sort });
      if (category) qs.set("category", category);
      if (minRating) qs.set("minRating", minRating);
      if (maxPrice) qs.set("maxPrice", maxPrice);
      const res = await api.get(`/providers?${qs.toString()}`);
      setProviders(res.data.providers);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [category, lat, lng, radius, minRating, maxPrice, sort]);

  useEffect(() => {
    const t = setTimeout(() => fetchResults(), 350);
    return () => clearTimeout(t);
  }, [fetchResults]);

  const [locating, setLocating] = useState(false);
  const [detected, setDetected] = useState("");

  const useMyLocation = async () => {
    if (locating) return;
    setLocating(true);
    setGeoStatus("");
    setDetected("");
    try {
      const pos = await getPosition();
      const lat = pos.coords.latitude.toFixed(4);
      const lng = pos.coords.longitude.toFixed(4);
      setGeoStatus("Reading your area…");
      const { name, matchedArea } = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      setGeoStatus("");
      setDetected(name);
      saveCity({ name, lat: matchedArea ? matchedArea.lat : lat, lng: matchedArea ? matchedArea.lng : lng });
      setParams({
        lat: matchedArea ? matchedArea.lat : lat,
        lng: matchedArea ? matchedArea.lng : lng,
        area: name,
      });
    } catch (err) {
      setGeoStatus(
        err.code === 1
          ? "Location permission denied — pick an area below instead"
          : "Could not detect your location — pick an area below"
      );
    } finally {
      setLocating(false);
    }
  };

  const selectCls =
    "w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm bg-white focus:outline-none focus:border-brand-500";
  const labelCls = "text-[11px] font-mono uppercase tracking-widest text-zinc-400";

  const activeCategory = categories.find((c) => c.slug === category);

  const activeFilterCount = [minRating && "rating", maxPrice && "price", sort !== "smart" && "sort"].filter(Boolean).length + (radius !== "25" ? 1 : 0);

  /* ── Filter panel (used in sidebar + mobile drawer) ── */
  const FilterPanel = (
    <div className="space-y-5">
      {/* Location */}
      <div>
        <p className={labelCls}>Location</p>
        <div className="mt-2 space-y-2">
          <select
            value={`${lat},${lng}`}
            onChange={(e) => {
              const [nlat, nlng] = e.target.value.split(",");
              const area = AREAS.find((a) => a.lat == nlat && a.lng == nlng);
              if (area) saveCity({ name: area.name, lat: area.lat, lng: area.lng });
              setParams({ lat: nlat, lng: nlng, area: area?.name || "Custom" });
            }}
            className={selectCls}
          >
            {AREAS.map((a) => (
              <option key={a.name} value={`${a.lat},${a.lng}`}>
                {a.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-sm transition-colors disabled:opacity-70 ${
              detected
                ? "border-brand-400 bg-brand-50 text-brand-700"
                : "border-zinc-300 text-zinc-600 hover:border-brand-400 hover:text-brand-700 hover:bg-brand-50"
            }`}
          >
            {locating ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-zinc-300 border-t-brand-600 animate-spin" />
                Detecting…
              </>
            ) : detected ? (
              <>📍 {detected}</>
            ) : (
              <>📍 Use my location</>
            )}
          </button>
          {geoStatus && <p className="text-xs text-amber-600 px-1">{geoStatus}</p>}
        </div>
      </div>

      {/* Distance */}
      <div>
        <p className={labelCls}>Distance</p>
        <select value={radius} onChange={(e) => setParam("radius", e.target.value)} className={`${selectCls} mt-2`}>
          {[3, 5, 10, 25, 50].map((r) => (
            <option key={r} value={r}>
              Within {r} km
            </option>
          ))}
        </select>
      </div>

      {/* Rating */}
      <div>
        <p className={labelCls}>Minimum rating</p>
        <select value={minRating} onChange={(e) => setParam("minRating", e.target.value)} className={`${selectCls} mt-2`}>
          <option value="">Any rating</option>
          <option value="4.5">4.5★ &amp; above</option>
          <option value="4">4★ &amp; above</option>
          <option value="3">3★ &amp; above</option>
        </select>
      </div>

      {/* Price */}
      <div>
        <p className={labelCls}>Max price (₹ per visit)</p>
        <input
          type="number"
          min="0"
          placeholder="No limit"
          value={maxPrice}
          onChange={(e) => setParam("maxPrice", e.target.value)}
          className={`${selectCls} mt-2`}
        />
      </div>

      {/* Sort */}
      <div>
        <p className={labelCls}>Sort by</p>
        <select value={sort} onChange={(e) => setParam("sort", e.target.value)} className={`${selectCls} mt-2`}>
          <option value="smart">Best match</option>
          <option value="rating">Highest rated</option>
          <option value="price">Lowest price</option>
          <option value="distance">Nearest first</option>
        </select>
      </div>

      {hasFilters && (
        <button
          onClick={resetFilters}
          className="w-full py-2.5 rounded-full border border-zinc-300 text-sm text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          Reset all filters
        </button>
      )}
    </div>
  );

  const categoryList = (
    <div className="space-y-1">
      <button
        onClick={() => setParam("category", "")}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
          !category
            ? "bg-brand-600 text-white font-medium"
            : "text-zinc-600 hover:bg-zinc-100"
        }`}
      >
        All services
      </button>
      {categories.map((c) => (
        <button
          key={c._id}
          onClick={() => {
            setParam("category", c.slug);
            if (filtersOpen) setFiltersOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-colors ${
            category === c.slug
              ? "bg-brand-600 text-white font-medium"
              : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          <span className="text-base leading-none">{CATEGORY_EMOJI[c.slug] || "🛠️"}</span>
          <span className="text-left">{c.name}</span>
          {category === c.slug && (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="ml-auto w-4 h-4">
              <path d="m5 12 5 5L20 7" />
            </svg>
          )}
        </button>
      ))}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Compact header */}
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Search results</span>
            <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-1">
              {activeCategory ? activeCategory.name : "All services"}
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              Verified professionals near <b>{areaName}</b>
            </p>
          </div>
          {/* Mobile filter toggle */}
          <button
            onClick={() => setFiltersOpen((o) => !o)}
            className="lg:hidden flex items-center gap-2 px-4 py-2.5 rounded-full border border-zinc-300 bg-white text-sm font-medium text-zinc-700"
          >
            ⚙︎ Filters
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-[11px] grid place-items-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </Reveal>

      <div className="mt-6 flex gap-8 items-start">
        {/* ── Sidebar (desktop) ── */}
        <aside className="hidden lg:block w-60 shrink-0 sticky top-24 space-y-6">
          <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
            <p className={labelCls}>Service type</p>
            <div className="mt-3">{categoryList}</div>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
            <p className={labelCls}>Filters</p>
            <div className="mt-3">{FilterPanel}</div>
          </div>
        </aside>

        {/* ── Mobile filter drawer ── */}
        {filtersOpen && (
          <div className="lg:hidden fixed inset-x-0 bottom-0 top-16 z-40 bg-paper overflow-y-auto px-4 py-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-medium text-lg text-zinc-900">Filters</h2>
              <button
                onClick={() => setFiltersOpen(false)}
                className="text-sm px-4 py-2 rounded-full bg-zinc-900 text-white"
              >
                Done
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm mb-4">
              <p className={labelCls}>Service type</p>
              <div className="mt-3">{categoryList}</div>
            </div>
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
              <p className={labelCls}>Filters</p>
              <div className="mt-3">{FilterPanel}</div>
            </div>
          </div>
        )}

        {/* ── Results column ── */}
        <main className="flex-1 min-w-0">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex flex-wrap items-center gap-3">
              <span className="flex-1 min-w-[200px]">{error}</span>
              <button
                onClick={fetchResults}
                className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition-colors"
              >
                Try again
              </button>
            </div>
          )}

          {!providers && !error && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-56 rounded-2xl bg-zinc-200/70 animate-pulse" />
              ))}
            </div>
          )}

          {providers && providers.length === 0 && (
            <div className="text-center py-16 bg-white rounded-2xl border border-zinc-200">
              <div className="text-4xl">🔍</div>
              <p className="mt-4 font-medium text-zinc-700">No providers found</p>
              <p className="text-sm text-zinc-500 mt-1">
                Try widening the search radius or clearing filters.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {radius !== "50" && (
                  <button
                    onClick={() => setParam("radius", "50")}
                    className="px-4 py-2 rounded-full bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium transition-colors"
                  >
                    Search within 50 km
                  </button>
                )}
                {hasFilters && (
                  <button
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-full border border-zinc-300 text-zinc-600 hover:bg-zinc-100 text-sm transition-colors"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            </div>
          )}

          {providers && providers.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <p className="text-sm text-zinc-500">
                  {providers.length} provider{providers.length > 1 ? "s" : ""} found
                  <span className="text-zinc-400"> · within {radius} km of {areaName}</span>
                </p>
                {category && (
                  <FilterChip label={categories.find((c) => c.slug === category)?.name || category} onClear={() => setParam("category", "")} />
                )}
                {minRating && <FilterChip label={`${minRating}★ & up`} onClear={() => setParam("minRating", "")} />}
                {maxPrice && <FilterChip label={`Under ₹${maxPrice}`} onClear={() => setParam("maxPrice", "")} />}
                {sort !== "smart" && (
                  <FilterChip label={{ rating: "Top rated", price: "Lowest price", distance: "Nearest" }[sort] || sort} onClear={() => setParam("sort", "smart")} />
                )}
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {providers.map((p) => (
                  <ProviderCard key={p._id} provider={p} />
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
