import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";
import { StatusBadge } from "./MyBookings.jsx";

const EARNED = ["completed", "reviewed"];
const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "history", label: "History" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "in_progress", label: "In progress" },
  { key: "history2", label: "Completed", statuses: EARNED },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
];
const FILTER_MAP = Object.fromEntries(
  FILTERS.map((f) => [f.key, f.statuses || (f.key === "all" ? null : f.key === "active" ? ["pending", "accepted", "in_progress"] : f.key === "history" ? [...EARNED, "rejected", "cancelled"] : [f.key])])
);

export default function ProviderBookings() {
  const [bookings, setBookings] = useState(null);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    Promise.all([
      api.get("/providers/me/bookings"),
      api.get("/providers/me/stats"),
    ])
      .then(([b, s]) => {
        setBookings(b.data.bookings);
        setStats(s.data.stats);
      })
      .catch((err) => setError(getErrorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id, status) => {
    setError("");
    setBusyId(id);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const statuses = FILTER_MAP[filter];
  const visible = bookings?.filter((b) => !statuses || statuses.includes(b.status));
  const count = (f) => {
    const ss = FILTER_MAP[f];
    return bookings?.filter((b) => !ss || ss.includes(b.status)).length ?? 0;
  };
  const earned = bookings?.filter((b) => EARNED.includes(b.status)).reduce((s, b) => s + (b.estimatedPrice || 0), 0) ?? 0;

  const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">For providers</span>
        <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-2">Booking Requests</h1>
        <p className="text-zinc-500 mt-1 text-sm">
          Accept, reject and manage incoming service requests.
        </p>
      </Reveal>

      {/* Earnings summary */}
      {stats && (
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Earned (₹)", value: stats.revenue.toLocaleString("en-IN") },
            { label: "Pipeline (₹)", value: stats.potentialRevenue.toLocaleString("en-IN") },
            { label: "Jobs done", value: stats.completedJobs },
            { label: "Rating", value: `${stats.rating} (${stats.reviewCount})` },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
              <div className="text-2xl font-display font-medium tracking-tight text-zinc-900">{s.value}</div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 flex gap-2 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3.5 py-2 rounded-full border text-sm transition-colors ${
              filter === f.key
                ? "border-brand-500 bg-brand-50 text-brand-700 font-medium"
                : "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            {f.label} ({count(f.key)})
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {!bookings && !error && (
        <div className="mt-6 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-zinc-200 animate-pulse" />
          ))}
        </div>
      )}

      {visible && visible.length === 0 && (
        <div className="mt-10 text-center">
          <div className="text-4xl">📭</div>
          <p className="mt-4 font-medium text-zinc-700">No bookings in this view</p>
          <p className="text-sm text-zinc-500 mt-1">
            Requests appear here as soon as customers book you.
          </p>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {visible?.map((b) => (
          <div key={b._id} className="bg-white rounded-xl border border-zinc-200 p-5">
            <div className="flex flex-wrap items-start gap-4">
              <div className="flex-1 min-w-[220px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-zinc-900">
                    {b.customerId?.name || "Customer"}
                  </h3>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-sm text-zinc-500 mt-1">
                  {b.categoryId?.name} · 📅 {fmtDate(b.serviceDate)} · 🕐{" "}
                  {b.timeSlot.replace("-", " – ")}
                </p>
                <p className="text-sm text-zinc-600 mt-1">📍 {b.address}</p>
                {b.problemDescription && (
                  <p className="text-sm text-zinc-600 mt-2 bg-zinc-50 rounded-lg px-3 py-2 border border-zinc-100">
                    “{b.problemDescription}”
                  </p>
                )}
                {b.additionalInstructions && (
                  <p className="text-sm text-zinc-500 mt-1">ℹ️ {b.additionalInstructions}</p>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs text-zinc-400">
                  {EARNED.includes(b.status) ? "Earned" : "Estimated"}
                </div>
                <div className={`font-bold ${EARNED.includes(b.status) ? "text-green-600" : "text-zinc-900"}`}>
                  ₹{b.estimatedPrice}
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2 justify-end">
              {b.status === "pending" && (
                <>
                  <button
                    disabled={busyId === b._id}
                    onClick={() => setStatus(b._id, "rejected")}
                    className="text-sm px-4 py-2 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                  <button
                    disabled={busyId === b._id}
                    onClick={() => setStatus(b._id, "accepted")}
                    className="text-sm px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white disabled:opacity-50"
                  >
                    Accept
                  </button>
                </>
              )}
              {b.status === "accepted" && (
                <button
                  disabled={busyId === b._id}
                  onClick={() => setStatus(b._id, "in_progress")}
                  className="text-sm px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
                >
                  Start work
                </button>
              )}
              {b.status === "in_progress" && (
                <button
                  disabled={busyId === b._id}
                  onClick={() => setStatus(b._id, "completed")}
                  className="text-sm px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white disabled:opacity-50"
                >
                  Mark completed
                </button>
              )}
              {EARNED.includes(b.status) && (
                <span className="text-sm px-4 py-2 rounded-full bg-green-50 text-green-700">
                  ✓ Job done
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
