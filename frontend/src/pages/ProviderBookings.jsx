import { useEffect, useState, useRef } from "react";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";
import BookingChat from "../components/BookingChat.jsx";
import { StatusBadge } from "./MyBookings.jsx";
import { useToast, usePageTitle } from "../components/UX.jsx";
import { getPosition } from "../utils/locations.js";

/* ── Arrival → Selfie → Start OTP → Photos → End OTP workflow ── */
const JobWorkflow = ({ booking, reload }) => {
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [otp, setOtp] = useState("");
  const [finalAmount, setFinalAmount] = useState(booking.estimatedPrice);
  const [geoBusy, setGeoBusy] = useState(false);

  const say = (type, text) => setMsg({ type, text });

  const post = async (path, data, tag) => {
    setBusy(tag);
    say("", "");
    try {
      const { data: res } = await api.post(`/bookings/${booking._id}${path}`, data);
      say("ok", res.message || "Done");
      reload();
    } catch (err) {
      say("err", getErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const confirmArrival = async () => {
    setGeoBusy(true);
    say("", "");
    try {
      const pos = await getPosition({ timeout: 12000 });
      await post(
        "/verify-arrival",
        { lat: pos.coords.latitude, lng: pos.coords.longitude },
        "arrival"
      );
    } catch (err) {
      say(
        "err",
        err.code === 1
          ? "Location permission denied — enable it to verify arrival"
          : "Could not get your GPS location"
      );
    } finally {
      setGeoBusy(false);
    }
  };

  const uploadFile = (path, file, tag) => {
    const fd = new FormData();
    fd.append("photo", file);
    post(path, fd, tag);
  };

  const uploadPhotos = (files, type) => {
    const fd = new FormData();
    fd.append("type", type);
    [...files].slice(0, 4).forEach((f) => fd.append("photos", f));
    post("/photos", fd, `photos-${type}`);
  };

  if (booking.status === "accepted") {
    const arrived = !!booking.arrival?.arrivedAt;
    const selfie = !!booking.identitySelfie;
    return (
      <div className="mt-4 p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
        <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
          Pre-start verification — 3 steps
        </p>
        {msg.text && (
          <p className={`text-sm ${msg.type === "ok" ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>
        )}
        <ol className="space-y-2 text-sm">
          <li className="flex items-center gap-2 flex-wrap">
            <StepDot done={arrived} n="1" />
            <span className={arrived ? "text-zinc-400 line-through" : "text-zinc-700"}>
              Confirm GPS arrival at {booking.address.length > 40 ? booking.address.slice(0, 40) + "…" : booking.address}
            </span>
            {!arrived && (
              <button
                onClick={confirmArrival}
                disabled={geoBusy}
                className="ml-auto text-xs px-3.5 py-2 rounded-full bg-brand-600 hover:bg-brand-500 text-white disabled:opacity-60"
              >
                {geoBusy ? "Locating…" : "📍 Confirm arrival"}
              </button>
            )}
            {arrived && booking.arrival.verified && (
              <span className="text-xs text-green-700">✓ verified{booking.arrival.distanceKm != null ? ` · ${booking.arrival.distanceKm} km` : ""}</span>
            )}
            {arrived && !booking.arrival.verified && (
              <span className="text-xs text-amber-700">⚠ outside verified area</span>
            )}
          </li>
          <li className="flex items-center gap-2 flex-wrap">
            <StepDot done={selfie} n="2" />
            <span className={selfie ? "text-zinc-400 line-through" : "text-zinc-700"}>
              Live identity selfie (in uniform)
            </span>
            {!selfie && arrived && (
              <label className="ml-auto text-xs px-3.5 py-2 rounded-full bg-brand-600 hover:bg-brand-500 text-white cursor-pointer">
                📸 Take selfie
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={(e) => e.target.files[0] && uploadFile("/selfie", e.target.files[0], "selfie")}
                />
              </label>
            )}
            {selfie && <img src={booking.identitySelfie} alt="selfie" className="w-8 h-8 rounded-full object-cover border border-green-300" />}
          </li>
          <li className="flex items-center gap-2 flex-wrap">
            <StepDot done={false} n="3" />
            <span className="text-zinc-700">Enter the customer's 6-digit Start OTP</span>
          </li>
        </ol>
        {arrived && selfie && (
          <div className="flex gap-2 pt-1">
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              inputMode="numeric"
              className="w-36 px-3 py-2.5 rounded-xl border border-zinc-300 font-mono text-lg tracking-widest text-center focus:outline-none focus:border-brand-500"
            />
            <button
              onClick={() => post("/start", { code: otp }, "start")}
              disabled={busy === "start" || otp.length !== 6}
              className="px-5 py-2.5 rounded-full bg-green-600 hover:bg-green-700 text-white text-sm font-medium disabled:opacity-60"
            >
              {busy === "start" ? "Starting…" : "▶ Start job"}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (booking.status === "in_progress") {
    const before = booking.photos?.before?.length || 0;
    const after = booking.photos?.after?.length || 0;
    return (
      <div className="mt-4 p-4 rounded-xl bg-purple-50/50 border border-purple-200/60 space-y-3">
        {msg.text && (
          <p className={`text-sm ${msg.type === "ok" ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>
        )}
        <div className="flex items-center gap-4 flex-wrap text-sm">
          <span className="text-zinc-700">
            📷 Before: <b>{before}</b>
          </span>
          <span className="text-zinc-700">
            📷 After: <b>{after}</b>
          </span>
          <label className="text-xs px-3 py-2 rounded-full border border-zinc-300 bg-white hover:bg-zinc-50 cursor-pointer">
            + Before photos
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files.length && uploadPhotos(e.target.files, "before")}
            />
          </label>
          <label className="text-xs px-3 py-2 rounded-full border border-zinc-300 bg-white hover:bg-zinc-50 cursor-pointer">
            + After photos
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files.length && uploadPhotos(e.target.files, "after")}
            />
          </label>
          {busy.startsWith("photos") && <span className="text-xs text-zinc-500">Uploading…</span>}
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <span className="text-sm text-zinc-700">Final bill (₹)</span>
          <input
            type="number"
            min="0"
            value={finalAmount}
            onChange={(e) => setFinalAmount(e.target.value)}
            className="w-28 px-3 py-2 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-brand-500"
          />
          <input
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="End OTP"
            inputMode="numeric"
            className="w-32 px-3 py-2 rounded-xl border border-zinc-300 font-mono text-lg tracking-widest text-center focus:outline-none focus:border-brand-500"
          />
          <button
            onClick={() => post("/end", { code: otp, finalAmount: Number(finalAmount) }, "end")}
            disabled={busy === "end" || otp.length !== 6}
            className="px-5 py-2.5 rounded-full bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium disabled:opacity-60"
          >
            {busy === "end" ? "Closing…" : "✓ Close job"}
          </button>
          {after === 0 && (
            <span className="text-xs text-amber-700">⚠ An after photo is required to close</span>
          )}
        </div>
      </div>
    );
  }

  return null;
};

/* ── Live GPS tracking for the active job ──
   Auto-starts the moment a booking is accepted (customer sees the van move,
   UrbanCo-style). Provider can pause/resume; browser permission is asked once. */
const LocationSharing = ({ booking }) => {
  const [sharing, setSharing] = useState(false);
  const [denied, setDenied] = useState(false);
  const [lastPing, setLastPing] = useState(null);
  const [tick, setTick] = useState(0);
  const [error, setError] = useState("");
  const timerRef = useRef(null);
  const autoTriedRef = useRef(false);
  const active = ["accepted", "in_progress"].includes(booking.status);

  const ping = async () => {
    try {
      const pos = await getPosition({ timeout: 10000 });
      const { data } = await api.post(`/bookings/${booking._id}/location`, {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
      setLastPing(new Date());
      setError("");
      return data;
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      if (/permission|denied|blocked/i.test(msg)) setDenied(true);
      return null;
    }
  };

  const start = async () => {
    const first = await ping();
    if (!first) return; // permission denied or network error — keep UI honest
    setSharing(true);
  };

  const stop = () => {
    setSharing(false);
    clearInterval(timerRef.current);
    timerRef.current = null;
  };

  // Auto-start once per mount when the job is active
  useEffect(() => {
    if (active && !sharing && !denied && !autoTriedRef.current) {
      autoTriedRef.current = true;
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (sharing) {
      timerRef.current = setInterval(ping, 20000);
    }
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharing]);

  useEffect(() => {
    if (!active) stop();
  }, [active]);

  // re-render every 5s so "updated Xs ago" stays fresh
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => () => clearInterval(timerRef.current), []);

  if (!active) return null;
  const secsAgo = lastPing ? Math.round((Date.now() - lastPing) / 1000) : null;

  return (
    <div className="mt-3">
      {sharing ? (
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-2 pl-3 pr-4 py-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-500 text-white text-sm font-medium shadow-sm shadow-green-600/20">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-60" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
            </span>
            Live location sharing
          </span>
          <span key={tick} className="text-xs text-zinc-400">
            {secsAgo != null ? `updated ${secsAgo < 5 ? "just now" : secsAgo + "s ago"}` : "connecting…"}
          </span>
          <button
            onClick={stop}
            className="text-xs px-3 py-1.5 rounded-full border border-zinc-200 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-700 transition-colors"
          >
            Pause
          </button>
        </div>
      ) : (
        <button
          onClick={start}
          disabled={denied}
          className={`inline-flex items-center gap-2 text-sm px-4 py-2 rounded-full font-medium transition-all ${
            denied
              ? "bg-zinc-100 text-zinc-400 cursor-not-allowed"
              : "bg-brand-600 hover:bg-brand-500 text-white shadow-sm shadow-brand-600/20 active:scale-[0.98]"
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {denied ? "Location blocked — enable it in your browser" : "Resume live location"}
        </button>
      )}
      {error && !denied && <span className="text-xs text-amber-600 ml-2">{error}</span>}
    </div>
  );
};

const StepDot = ({ done, n }) => (
  <span
    className={`w-6 h-6 rounded-full grid place-items-center text-xs font-bold shrink-0 ${
      done ? "bg-green-600 text-white" : "bg-white border border-zinc-300 text-zinc-500"
    }`}
  >
    {done ? "✓" : n}
  </span>
);

const EARNED = ["completed", "reviewed"];
const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "pending", label: "Pending" },
  { key: "in_progress", label: "In progress" },
  { key: "history2", label: "Completed", statuses: EARNED },
  { key: "history", label: "History" },
];
const FILTER_MAP = Object.fromEntries(
  FILTERS.map((f) => [f.key, f.statuses || (f.key === "all" ? null : f.key === "active" ? ["pending", "accepted", "in_progress"] : f.key === "history" ? [...EARNED, "rejected", "cancelled"] : [f.key])])
);

export default function ProviderBookings() {
  usePageTitle("Booking Requests");
  const toast = useToast();
  const [bookings, setBookings] = useState(null);
  const [stats, setStats] = useState(null);
  const [payments, setPayments] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [chatFor, setChatFor] = useState(null);

  const load = () =>
    Promise.all([
      api.get("/providers/me/bookings"),
      api.get("/providers/me/stats"),
      api.get("/payments/provider"),
    ])
      .then(([b, s, p]) => {
        setBookings(b.data.bookings);
        setStats(s.data.stats);
        setPayments(p.data.summary);
      })
      .catch((err) => setError(getErrorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  // Never miss a new request: refresh every 30s + on tab focus
  useEffect(() => {
    const t = setInterval(load, 30000);
    const onFocus = () => {
      if (document.visibilityState === "visible") load();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);

  const setStatus = async (id, status) => {
    setError("");
    setBusyId(id);
    try {
      const { data } = await api.patch(`/bookings/${id}/status`, { status });
      toast(
        data.alreadyInStatus
          ? data.message // e.g. "Booking was already accepted" — stale-list double-click
          : status === "accepted"
            ? "Booking accepted — customer notified"
            : "Booking rejected",
        data.alreadyInStatus ? "ok" : "ok"
      );
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const confirmCash = async (id, confirm) => {
    setBusyId(id);
    setError("");
    try {
      const { data } = await api.post(`/payments/cash/${id}/confirm`, { confirm });
      toast(data.message, "ok");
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
            {
              label: "Received (₹)",
              value: (payments?.net ?? 0).toLocaleString("en-IN"),
              cls: "text-green-600",
            },
            {
              label: "Awaiting payment (₹)",
              value: (payments?.awaiting?.net || 0).toLocaleString("en-IN"),
              cls: "text-amber-600",
              sub: payments?.awaiting?.count
                ? `${payments.awaiting.count} job${payments.awaiting.count > 1 ? "s" : ""} · customer owes ₹${payments.awaiting.gross.toLocaleString("en-IN")}`
                : "all settled ✓",
            },
            {
              label: "Pipeline (₹)",
              value: stats.potentialRevenue.toLocaleString("en-IN"),
            },
            { label: "Jobs done", value: `${stats.completedJobs} · ${stats.rating}★` },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
              <div className={`text-2xl font-display font-medium tracking-tight ${s.cls || "text-zinc-900"}`}>
                {s.value}
              </div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-1">{s.label}</div>
              {s.sub && <div className="text-[11px] text-zinc-400 mt-0.5">{s.sub}</div>}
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
          <div key={b._id} className={`bg-white rounded-xl border border-zinc-200 p-5 ${b.status === "pending" ? "border-l-4 border-l-amber-400" : ""}`}>
            <div className="flex flex-wrap items-start gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-[220px]">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-100 to-brand-300 border border-brand-200 overflow-hidden grid place-items-center shrink-0">
                  {b.customerId?.photo ? (
                    <img src={b.customerId.photo} alt="" loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-bold text-brand-700 text-sm">
                      {(b.customerId?.name || "C").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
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
              </div>
              <div className="text-right">
                <div className="text-xs text-zinc-400">
                  {b.payment?.status === "paid" ? (b.payment.method === "cash" ? "Received cash" : "Paid online") : EARNED.includes(b.status) ? "Earned (unpaid)" : "Estimated"}
                </div>
                <div
                  className={`font-bold ${
                    b.payment?.status === "paid"
                      ? "text-green-600"
                      : EARNED.includes(b.status)
                      ? "text-amber-600"
                      : "text-zinc-900"
                  }`}
                >
                  ₹{b.payment?.amount ?? b.estimatedPrice}
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2 justify-end">
              {b.status === "pending" && (
                <>
                  <button
                    disabled={busyId === b._id}
                    onClick={() => setStatus(b._id, "rejected")}
                    className="text-sm px-5 py-2 rounded-full border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                  >
                    Reject
                  </button>
                  <button
                    disabled={busyId === b._id}
                    onClick={() => setStatus(b._id, "accepted")}
                    className="text-sm px-5 py-2 rounded-full bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-500 text-white disabled:opacity-50 transition-all shadow-sm shadow-green-600/25"
                  >
                    {busyId === b._id ? "Accepting…" : "✓ Accept"}
                  </button>
                </>
              )}
              {b.payment?.status === "cash_pending" && (
                <div className="w-full flex flex-wrap items-center gap-2 justify-end">
                  <span className="text-sm text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full">
                    ⏳ Customer says they paid ₹{b.payment.amount.toLocaleString("en-IN")} cash
                  </span>
                  <button
                    disabled={busyId === b._id}
                    onClick={() => confirmCash(b._id, true)}
                    className="text-sm px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50"
                  >
                    {busyId === b._id ? "…" : "✓ Confirm received"}
                  </button>
                  <button
                    disabled={busyId === b._id}
                    onClick={() => confirmCash(b._id, false)}
                    className="text-sm px-4 py-2 rounded-full border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    ✕ I didn't receive it
                  </button>
                </div>
              )}
              {EARNED.includes(b.status) && b.payment?.status === "unpaid" && (
                <button
                  disabled={busyId === b._id}
                  onClick={() => confirmCash(b._id, true)}
                  className="text-sm px-4 py-2 rounded-full bg-white border border-zinc-300 text-zinc-700 hover:border-emerald-400 hover:text-emerald-700 transition-colors disabled:opacity-50"
                >
                  💵 Mark cash received
                </button>
              )}
              {EARNED.includes(b.status) && (
                <span
                  className={`text-sm px-4 py-2 rounded-full ${
                    b.payment?.status === "paid"
                      ? "bg-green-100 text-green-800 border border-green-200"
                      : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                  }`}
                >
                  {b.payment?.status === "paid"
                    ? b.payment.method === "cash"
                      ? `💵 Cash received · you get ₹${b.payment.providerAmount}`
                      : `💰 Paid online · you get ₹${b.payment.providerAmount}`
                    : "✓ Job done · awaiting payment"}
                </span>
              )}
              {b.timer?.flaggedFast && (
                <span className="text-sm px-4 py-2 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  ⚠ Flagged: {b.timer.durationMinutes} min
                </span>
              )}
            </div>

            {/* Verification workflow (arrival / selfie / OTP / photos) */}
            <JobWorkflow booking={b} reload={load} />
            <LocationSharing booking={b} />

            {/* In-job chat with the customer */}
            {["accepted", "in_progress"].includes(b.status) && (
              <button
                onClick={() => setChatFor(chatFor === b._id ? null : b._id)}
                className={`inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full font-medium transition-all active:scale-[0.98] ${
                  chatFor === b._id
                    ? "bg-zinc-900 text-white"
                    : "bg-white border border-zinc-300 text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
                }`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
                </svg>
                {chatFor === b._id ? "Close chat" : "Message customer"}
              </button>
            )}
            {chatFor === b._id && ["accepted", "in_progress"].includes(b.status) && (
              <BookingChat bookingId={b._id} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
