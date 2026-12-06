import { useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../services/api";

/* Loads Leaflet + OpenStreetMap tiles (free, no API key) once */
const loadLeaflet = () =>
  new Promise((resolve) => {
    if (window.L) return resolve(true);
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    js.onload = () => resolve(true);
    js.onerror = () => resolve(false);
    document.body.appendChild(js);
  });

const BRAND_PIN = (emoji, color) =>
  window.L.divIcon({
    html: `<div style="width:34px;height:34px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:16px">${emoji}</div>`,
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

/**
 * Live provider tracking map for a booking.
 * Polls GET /bookings/:id/track every 20s while open.
 */
export default function TrackMap({ bookingId, onClose }) {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const providerMarker = useRef(null);
  const destMarker = useRef(null);
  const lineRef = useRef(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0); // forces "x s ago" re-render

  // poll
  useEffect(() => {
    let stop = false;
    const poll = () =>
      api
        .get(`/bookings/${bookingId}/track`)
        .then(({ data: res }) => !stop && setData(res.tracking))
        .catch((err) => !stop && setError(getErrorMessage(err)));
    poll();
    const interval = setInterval(poll, 20000);
    const tickTimer = setInterval(() => setTick((t) => t + 1), 5000);
    return () => {
      stop = true;
      clearInterval(interval);
      clearInterval(tickTimer);
    };
  }, [bookingId]);

  // init map
  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((ok) => {
      if (cancelled) return;
      if (!ok || !mapEl.current || mapRef.current) return;
      mapRef.current = window.L.map(mapEl.current, {
        center: [23.0225, 72.5714],
        zoom: 13,
        zoomControl: true,
      });
      window.L
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
        })
        .addTo(mapRef.current);
      setReady(true);
    });
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // draw markers
  useEffect(() => {
    if (!ready || !data || !mapRef.current) return;
    const L = window.L;
    const { provider, destination } = data;

    if (provider.lat != null) {
      if (!providerMarker.current) {
        providerMarker.current = L.marker([provider.lat, provider.lng], {
          icon: BRAND_PIN("🛠️", "#2563eb"),
        }).addTo(mapRef.current);
      } else {
        providerMarker.current.setLatLng([provider.lat, provider.lng]);
      }
      if (!destMarker.current && destination) {
        destMarker.current = L.marker([destination.lat, destination.lng], {
          icon: BRAND_PIN("🏠", "#16a34a"),
        }).addTo(mapRef.current);
      }
      if (destination && !lineRef.current) {
        lineRef.current = L.polyline(
          [
            [provider.lat, provider.lng],
            [destination.lat, destination.lng],
          ],
          { color: "#2563eb", dashArray: "6 8", weight: 2, opacity: 0.7 }
        ).addTo(mapRef.current);
      }
      // fit once
      if (!mapRef.current._fitted) {
        mapRef.current._fitted = true;
        const pts = destination
          ? [
              [provider.lat, provider.lng],
              [destination.lat, destination.lng],
            ]
          : [[provider.lat, provider.lng]];
        mapRef.current.fitBounds(L.latLngBounds(pts).pad(0.35));
      }
    }
  }, [ready, data, tick]);

  const ago = data?.provider?.updatedAt
    ? Math.max(0, Math.round((Date.now() - new Date(data.provider.updatedAt).getTime()) / 1000))
    : null;

  return (
    <div className="mt-4 p-4 rounded-xl bg-blue-50/60 border border-blue-200">
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="text-[11px] font-mono uppercase tracking-widest text-blue-700">
          Live tracking
        </p>
        <button
          onClick={onClose}
          className="text-xs px-3 py-1.5 rounded-full border border-blue-300 text-blue-700 hover:bg-blue-100"
        >
          Hide map
        </button>
      </div>

      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}

      <div
        ref={mapEl}
        className="w-full h-64 rounded-xl overflow-hidden border border-blue-200 bg-zinc-200"
      />

      {data && (
        <div className="mt-3 flex items-center gap-3 flex-wrap text-sm">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-medium ${
              data.sharing
                ? "bg-green-100 text-green-700"
                : data.active
                ? "bg-amber-100 text-amber-700"
                : "bg-zinc-100 text-zinc-500"
            }`}
          >
            {data.sharing
              ? "● Live — sharing now"
              : data.active
              ? "○ Waiting for provider's location"
              : "Job completed — tracking closed"}
          </span>
          {data.distanceKm != null && (
            <span className="text-zinc-600">
              📍 <b>{data.distanceKm} km</b> from your address
            </span>
          )}
          {ago != null && (
            <span className="text-xs text-zinc-400">updated {ago}s ago</span>
          )}
        </div>
      )}
      {!data && !error && <p className="text-xs text-zinc-400 mt-2">Loading…</p>}
    </div>
  );
}
