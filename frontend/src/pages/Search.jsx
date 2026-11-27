import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";
import ProviderCard from "../components/ProviderCard";
import { AREAS } from "../utils/locations.js";

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState("");
  const [geoStatus, setGeoStatus] = useState("");

  const category = searchParams.get("category") || "";
  const lat = searchParams.get("lat") || AREAS[0].lat;
  const lng = searchParams.get("lng") || AREAS[0].lng;
  const areaName = searchParams.get("area") || AREAS[0].name;
  const radius = searchParams.get("radius") || "10";
  const minRating = searchParams.get("minRating") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "smart";

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "" || value == null) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const hasFilters =
    !!category || !!minRating || !!maxPrice || sort !== "smart" || radius !== "10";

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
    fetchResults();
  }, [fetchResults]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation is not supported by your browser");
      return;
    }
    setGeoStatus("Detecting your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus("");
        setParam("lat", pos.coords.latitude.toFixed(4));
        setParam("lng", pos.coords.longitude.toFixed(4));
        setParam("area", "My location");
      },
      () => setGeoStatus("Could not get your location – pick an area instead"),
      { timeout: 10000 }
    );
  };

  const selectCls =
    "px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white";
  const chipCls = (active) =>
    `px-3.5 py-2 rounded-lg border text-sm transition-colors ${
      active
        ? "border-brand-500 bg-brand-50 text-brand-700 font-medium"
        : "border-zinc-300 text-zinc-600 hover:bg-zinc-50 bg-white"
    }`;

  const activeCategory = categories.find((c) => c.slug === category);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Search results</span>
        <h1 className="text-3xl md:text-4xl font-display font-medium tracking-tight text-zinc-900 mt-2">
          {activeCategory ? activeCategory.name : "All"} service providers
        </h1>
        <p className="text-zinc-500 text-sm mt-2">
          Showing verified professionals near <b>{areaName}</b>, within {radius} km
        </p>
      </Reveal>

      {/* Category chips */}
      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={() => setParam("category", "")} className={chipCls(!category)}>
          All
        </button>
        {categories.map((c) => (
          <button
            key={c._id}
            onClick={() => setParam("category", c.slug)}
            className={chipCls(category === c.slug)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Location + filters */}
      <div className="mt-4 bg-white rounded-xl border border-zinc-200 p-4 flex flex-wrap items-center gap-2">
        <select
          value={`${lat},${lng}`}
          onChange={(e) => {
            const [nlat, nlng] = e.target.value.split(",");
            const area = AREAS.find((a) => a.lat == nlat && a.lng == nlng);
            setParam("lat", nlat);
            setParam("lng", nlng);
            setParam("area", area?.name || "Custom");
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
          className="px-3 py-2 rounded-lg border border-brand-300 text-brand-700 text-sm hover:bg-brand-50"
        >
          📍 Use my location
        </button>
        {geoStatus && <span className="text-xs text-zinc-500">{geoStatus}</span>}

        <span className="mx-2 hidden sm:block w-px h-6 bg-zinc-200" />

        <select value={radius} onChange={(e) => setParam("radius", e.target.value)} className={selectCls}>
          {[3, 5, 10, 25, 50].map((r) => (
            <option key={r} value={r}>
              Within {r} km
            </option>
          ))}
        </select>
        <select value={minRating} onChange={(e) => setParam("minRating", e.target.value)} className={selectCls}>
          <option value="">Any rating</option>
          <option value="4.5">4.5★ & above</option>
          <option value="4">4★ & above</option>
          <option value="3">3★ & above</option>
        </select>
        <input
          type="number"
          placeholder="Max price ₹"
          value={maxPrice}
          onChange={(e) => setParam("maxPrice", e.target.value)}
          className={`${selectCls} w-32`}
        />
        <select value={sort} onChange={(e) => setParam("sort", e.target.value)} className={selectCls}>
          <option value="smart">Best match</option>
          <option value="rating">Highest rated</option>
          <option value="price">Lowest price</option>
          <option value="distance">Nearest</option>
        </select>
        {hasFilters && (
          <button
            onClick={resetFilters}
            className="text-sm px-3 py-2 rounded-lg text-zinc-500 hover:text-red-600 hover:bg-red-50"
          >
            ✕ Reset filters
          </button>
        )}
      </div>

      {/* Results */}
      <div className="mt-6">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {!providers && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 rounded-xl bg-zinc-200 animate-pulse" />
            ))}
          </div>
        )}

        {providers && providers.length === 0 && (
          <div className="text-center py-16">
            <div className="text-4xl">🔍</div>
            <p className="mt-4 font-medium text-zinc-700">No providers found</p>
            <p className="text-sm text-zinc-500 mt-1">
              Try increasing the radius or removing filters.
            </p>
          </div>
        )}

        {providers && providers.length > 0 && (
          <>
            <p className="text-sm text-zinc-500 mb-3">
              {providers.length} provider{providers.length > 1 ? "s" : ""} found
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {providers.map((p) => (
                <ProviderCard key={p._id} provider={p} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
