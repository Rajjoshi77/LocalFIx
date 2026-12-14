import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { usePageTitle } from "../components/UX.jsx";
import api, { getErrorMessage } from "../services/api";

const inputCls =
  "w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500";
const labelCls = "block text-sm font-medium text-zinc-700 mb-1";

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function Booking() {
  usePageTitle("Book appointment");
  const { providerId } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [error, setError] = useState("");
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [form, setForm] = useState({
    serviceDate: todayStr(),
    timeSlot: "",
    address: "",
    problemDescription: "",
    additionalInstructions: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    api
      .get(`/providers/${providerId}`)
      .then((res) => setProvider(res.data.provider))
      .catch((err) => setError(getErrorMessage(err)));
  }, [providerId]);

  const loadSlots = useCallback(async (date) => {
    setLoadingSlots(true);
    try {
      const res = await api.get(`/providers/${providerId}/slots?date=${date}`);
      setSlots(res.data.slots);
    } catch (err) {
      setError(getErrorMessage(err));
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [providerId]);

  useEffect(() => {
    if (provider) loadSlots(form.serviceDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, form.serviceDate]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.timeSlot) {
      setError("Please select a time slot");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/bookings", {
        providerId,
        serviceDate: form.serviceDate,
        timeSlot: form.timeSlot,
        address: form.address,
        problemDescription: form.problemDescription,
        additionalInstructions: form.additionalInstructions,
      });
      setSummary({ date: form.serviceDate, slot: form.timeSlot });
      setDone(true);
      setTimeout(() => navigate("/my-bookings"), 4000);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (error && !provider) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="text-4xl">😔</div>
        <p className="mt-4 text-zinc-700">{error}</p>
        <Link to="/search" className="text-brand-600 hover:underline text-sm mt-2 inline-block">
          Back to search
        </Link>
      </div>
    );
  }
  if (!provider) {
    return <div className="max-w-2xl mx-auto px-4 py-10 text-zinc-500">Loading…</div>;
  }

  if (done) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 grid place-items-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10 text-emerald-600">
            <path d="m5 12 5 5L20 7" />
          </svg>
        </div>
        <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-5">Booking request sent!</h1>
        <p className="text-zinc-500 mt-2">
          {provider.businessName} will confirm shortly — you'll get a notification the moment they accept.
        </p>
        {summary && (
          <div className="mt-6 bg-white rounded-2xl border border-zinc-200 p-5 text-sm text-left space-y-2 shadow-sm">
            <div className="flex justify-between"><span className="text-zinc-400">Date</span><span className="font-medium text-zinc-800">{new Date(summary.date + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span></div>
            <div className="flex justify-between"><span className="text-zinc-400">Time</span><span className="font-medium text-zinc-800">{summary.slot.replace("-", " – ")}</span></div>
            <div className="flex justify-between"><span className="text-zinc-400">Estimated</span><span className="font-medium text-zinc-800">₹{provider.startingPrice}</span></div>
          </div>
        )}
        <Link to="/my-bookings" className="mt-6 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 text-white font-medium text-sm shadow-lg shadow-brand-600/25">
          Go to my bookings →
        </Link>
        <p className="text-xs text-zinc-400 mt-3">Redirecting automatically…</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <nav className="text-xs text-zinc-400 flex items-center gap-1.5" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-600">Home</Link>
        <span>›</span>
        <Link to="/search" className="hover:text-brand-600">Find Services</Link>
        <span>›</span>
        <span className="text-zinc-600 font-medium">Book appointment</span>
      </nav>
      <Link to="/search" className="text-sm text-zinc-500 hover:text-brand-600 inline-block mt-2">
        ← Back to search results
      </Link>

      {/* Provider summary */}
      <div className="mt-4 bg-white rounded-xl border border-zinc-200 p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-100 to-brand-300 border border-brand-200 overflow-hidden grid place-items-center shrink-0">
          {provider.photo ? (
            <img src={provider.photo} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="font-bold text-brand-700">
              {provider.businessName?.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex-1">
          <h1 className="font-bold text-zinc-900">{provider.businessName}</h1>
          <p className="text-sm text-zinc-500">
            {provider.categories?.map((c) => c.name).join(", ")} · {provider.experience} yrs
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-zinc-400">Estimated</div>
          <div className="text-xl font-bold text-zinc-900">₹{provider.startingPrice}</div>
        </div>
      </div>

      <form onSubmit={submit} className="mt-4 bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>Service date</label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              required
              min={todayStr()}
              value={form.serviceDate}
              onChange={(e) => setForm({ ...form, serviceDate: e.target.value, timeSlot: "" })}
              className={`${inputCls} flex-1 min-w-[160px]`}
            />
            {[
              { label: "Today", d: 0 },
              { label: "Tomorrow", d: 1 },
            ].map(({ label, d }) => {
              const val = new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setForm({ ...form, serviceDate: val, timeSlot: "" })}
                  className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                    form.serviceDate === val
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-zinc-300 text-zinc-600 hover:border-brand-400"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className={labelCls}>Available time slots</label>
          {loadingSlots ? (
            <div className="flex gap-2 flex-wrap mt-1">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-10 w-32 rounded-lg bg-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              No slots on this date — the provider may be unavailable. Try another date.
            </p>
          ) : (
            <div className="flex gap-2 flex-wrap mt-1">
              {slots.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  disabled={!s.available}
                  onClick={() => setForm({ ...form, timeSlot: s.label })}
                  className={`px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                    form.timeSlot === s.label
                      ? "border-brand-500 bg-brand-600 text-white font-medium"
                      : s.available
                      ? "border-zinc-300 text-zinc-700 hover:border-brand-400 hover:bg-brand-50"
                      : "border-zinc-200 bg-zinc-100 text-zinc-400 line-through cursor-not-allowed"
                  }`}
                >
                  {s.label.replace("-", " – ")}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className={labelCls}>Service address</label>
          <input
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className={inputCls}
            placeholder="Flat 302, Sunrise Apartments, Your Street, City"
            maxLength={200}
          />
        </div>

        <div>
          <label className={labelCls}>Describe the problem</label>
          <textarea
            rows={3}
            value={form.problemDescription}
            onChange={(e) => setForm({ ...form, problemDescription: e.target.value })}
            className={inputCls}
            placeholder="e.g. Ceiling fan is not spinning even at full speed"
            maxLength={1000}
          />
        </div>

        <div>
          <label className={labelCls}>Additional instructions (optional)</label>
          <textarea
            rows={2}
            value={form.additionalInstructions}
            onChange={(e) => setForm({ ...form, additionalInstructions: e.target.value })}
            className={inputCls}
            placeholder="e.g. Please call before arriving, gate code 1234"
            maxLength={500}
          />
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-zinc-500 px-1">
          <span className="flex items-center gap-1.5">🔐 OTP-verified visit start</span>
          <span className="flex items-center gap-1.5">📍 Live tracking once accepted</span>
          <span className="flex items-center gap-1.5">💵 Pay after the job is done</span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-medium disabled:opacity-60 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-600/25"
        >
          {submitting ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              Sending request…
            </>
          ) : (
            <>Request booking →</>
          )}
        </button>
      </form>
    </div>
  );
}
