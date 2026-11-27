import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";

const inputCls =
  "w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500";
const labelCls = "block text-sm font-medium text-zinc-700 mb-1";

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function Booking() {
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
      setDone(true);
      setTimeout(() => navigate("/my-bookings"), 1500);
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
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="text-5xl">✅</div>
        <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-4">Booking request sent!</h1>
        <p className="text-zinc-500 mt-2">
          {provider.businessName} will confirm shortly. Redirecting to your bookings…
        </p>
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
        <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-200 overflow-hidden grid place-items-center text-xl shrink-0">
          {provider.photo ? (
            <img src={provider.photo} alt="" className="w-full h-full object-cover" />
          ) : (
            "🛠️"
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
          <input
            type="date"
            required
            min={todayStr()}
            value={form.serviceDate}
            onChange={(e) => setForm({ ...form, serviceDate: e.target.value, timeSlot: "" })}
            className={inputCls}
          />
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
            placeholder="Flat 302, Sunrise Apartments, Navrangpura, Ahmedabad"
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

        <p className="text-xs text-zinc-400">
          Payment is cash-on-service after the job is done. The final price may vary based on the
          actual work.
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-60"
        >
          {submitting ? "Sending request…" : "Request booking"}
        </button>
      </form>
    </div>
  );
}
