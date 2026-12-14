import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usePageTitle } from "../components/UX.jsx";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const inputCls =
  "w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500";
const labelCls = "block text-sm font-medium text-zinc-700 mb-1";

export default function ProviderProfile() {
  usePageTitle("My Services");
  const { providerProfile, setProviderProfile } = useAuth();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState(null); // {type: 'ok'|'err', text}
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [idVerif, setIdVerif] = useState(null);
  const [uploadingId, setUploadingId] = useState(false);
  const [idType, setIdType] = useState("aadhaar");
  const [idLast4, setIdLast4] = useState("");

  const loadIdVerif = () =>
    api.get("/providers/me/verify-id").then(({ data }) => setIdVerif(data)).catch(() => {});

  useEffect(() => {
    loadIdVerif();
    api.get("/services").then((res) => setCategories(res.data.categories));
  }, []);

  useEffect(() => {
    api
      .get("/providers/me")
      .then((res) => {
        const p = res.data.provider;
        setForm({
          businessName: p.businessName || "",
          description: p.description || "",
          experience: p.experience ?? 0,
          startingPrice: p.startingPrice ?? 299,
          serviceRadius: p.serviceRadius ?? 10,
          serviceArea: p.serviceArea || "",
          razorpayAccountId: p.razorpayAccountId || "",
          categories: p.categories?.map((c) => c._id) || [],
          days: p.availability?.days || [1, 2, 3, 4, 5, 6],
          startTime: p.availability?.startTime || "09:00",
          endTime: p.availability?.endTime || "18:00",
          slotMinutes: p.availability?.slotMinutes || 60,
          isAvailable: p.availability?.isAvailable ?? true,
          lng: p.location?.coordinates?.[0] ?? 72.5714,
          lat: p.location?.coordinates?.[1] ?? 23.0225,
          photo: p.photo || "",
        });
      })
      .catch((err) => setMessage({ type: "err", text: getErrorMessage(err) }));
  }, []);

  if (!form) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-zinc-500">
        {message?.type === "err" ? message.text : "Loading profile…"}
      </div>
    );
  }

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const toggleIn = (key, value) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value)
        ? f[key].filter((v) => v !== value)
        : [...f[key], value],
    }));

  const save = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await api.put("/providers/me", {
        businessName: form.businessName,
        description: form.description,
        experience: Number(form.experience) || 0,
        startingPrice: Number(form.startingPrice) || 0,
        serviceRadius: Number(form.serviceRadius) || 10,
        serviceArea: form.serviceArea,
        razorpayAccountId: form.razorpayAccountId,
        categories: form.categories,
        coordinates: [Number(form.lng), Number(form.lat)],
        availability: {
          days: form.days,
          startTime: form.startTime,
          endTime: form.endTime,
          slotMinutes: Number(form.slotMinutes) || 60,
          isAvailable: form.isAvailable,
        },
      });
      setProviderProfile(res.data.provider);
      setMessage({ type: "ok", text: "Profile saved successfully" });
    } catch (err) {
      setMessage({ type: "err", text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage(null);
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const res = await api.post("/providers/me/photo", fd);
      set("photo", res.data.photo);
      setMessage({ type: "ok", text: "Photo uploaded" });
    } catch (err) {
      setMessage({ type: "err", text: getErrorMessage(err) });
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleIdUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage(null);
    setUploadingId(true);
    try {
      const fd = new FormData();
      fd.append("idDoc", file);
      fd.append("docType", idType);
      fd.append("idLast4", idLast4);
      await api.post("/providers/me/verify-id", fd);
      await loadIdVerif();
      setMessage({ type: "ok", text: "ID submitted for verification" });
    } catch (err) {
      setMessage({ type: "err", text: getErrorMessage(err) });
    } finally {
      setUploadingId(false);
      e.target.value = "";
    }
  };

  const statusBadge = {
    approved: "bg-green-100 text-green-700 border-green-200",
    rejected: "bg-red-100 text-red-700 border-red-200",
    pending: "bg-amber-100 text-amber-700 border-amber-200",
  }[providerProfile?.verificationStatus || "pending"];

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Provider profile</span>
          <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-2">My Services</h1>
          <p className="text-zinc-500 mt-1 text-sm">
            Manage your business profile, pricing and availability.
          </p>
        </div>
        <span className={`px-3 py-1.5 rounded-full border text-sm font-medium capitalize ${statusBadge}`}>
          Verification: {providerProfile?.verificationStatus}
        </span>
      </div>

      {/* ── Trust: ID verification ── */}
      <div className="mt-4 bg-white rounded-xl border border-zinc-200 p-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-brand-600">Trust & verification</p>
            <h3 className="font-semibold text-zinc-900 mt-0.5">Government ID verification</h3>
          </div>
          {idVerif && (
            <span
              className={`text-xs px-3 py-1.5 rounded-full font-medium border ${
                idVerif.idDoc.status === "verified"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : idVerif.idDoc.status === "pending"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : idVerif.idDoc.status === "rejected"
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-zinc-50 text-zinc-500 border-zinc-200"
              }`}
            >
              {idVerif.idDoc.status === "verified"
                ? "🆔 ID Verified"
                : idVerif.idDoc.status === "pending"
                ? "⏳ Under review"
                : idVerif.idDoc.status === "rejected"
                ? "❌ Rejected — resubmit"
                : "Not submitted"}
            </span>
          )}
        </div>

        {idVerif?.idDoc?.status !== "verified" ? (
          <div className="mt-4 grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-600 mb-1 block">Document type</label>
              <select value={idType} onChange={(e) => setIdType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-zinc-300 text-sm">
                <option value="aadhaar">Aadhaar</option>
                <option value="pan">PAN card</option>
                <option value="driving_licence">Driving licence</option>
                <option value="voter_id">Voter ID</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-600 mb-1 block">Last 4 digits</label>
              <input
                value={idLast4}
                onChange={(e) => setIdLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="e.g. 4821"
                maxLength={4}
                className="w-full px-3 py-2 rounded-xl border border-zinc-300 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-600 mb-1 block">ID photo</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleIdUpload}
                disabled={uploadingId}
                className="w-full text-xs file:mr-2 file:px-3 file:py-2 file:rounded-full file:border-0 file:bg-brand-600 file:text-white file:text-xs disabled:opacity-60"
              />
            </div>
            {idVerif?.idDoc?.maskedId && (
              <p className="sm:col-span-3 text-[11px] text-zinc-400">
                Submitted: {idVerif.idDoc.maskedId} ({idVerif.idDoc.docType}) — status: {idVerif.idDoc.status}
                {idVerif.idDoc.note ? ` · ${idVerif.idDoc.note}` : ""}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            🆔 Your {idVerif.idDoc.docType.replace("_", " ")} ({idVerif.idDoc.maskedId}) is verified. Customers see the ID-Verified badge on your profile.
          </p>
        )}
      </div>

      {message && (
        <div
          className={`mt-4 p-3 rounded-lg border text-sm ${
            message.type === "ok"
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={save} className="mt-6 bg-white rounded-xl border border-zinc-200 p-6 space-y-5">
        {/* Photo + business name */}
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-zinc-100 border border-zinc-200 overflow-hidden grid place-items-center text-2xl text-zinc-400 shrink-0">
            {form.photo ? (
              <img
                src={`${form.photo}?t=${Date.now()}`}
                alt="Profile"
                className="w-full h-full object-cover"
                onError={(e) => (e.target.style.display = "none")}
              />
            ) : (
              "🛠️"
            )}
          </div>
          <div>
            <label className={labelCls}>Profile photo</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhoto}
              className="text-sm text-zinc-600 file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:text-sm hover:file:bg-brand-100"
            />
            {uploadingPhoto && <p className="text-xs text-zinc-500 mt-1">Uploading…</p>}
            <p className="text-xs text-zinc-400 mt-1">JPG, PNG or WebP · max 5MB</p>
          </div>
        </div>

        <div>
          <label className={labelCls}>Business name</label>
          <input
            required
            value={form.businessName}
            onChange={(e) => set("businessName", e.target.value)}
            className={inputCls}
            placeholder="Ram Electrical Services"
          />
        </div>

        <div>
          <label className={labelCls}>Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={inputCls}
            placeholder="Describe the services you offer…"
            maxLength={1000}
          />
        </div>

        {/* Categories */}
        <div>
          <label className={labelCls}>Service categories</label>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => toggleIn("categories", c._id)}
                className={`px-4 py-2 rounded-lg border text-sm transition-colors ${
                  form.categories.includes(c._id)
                    ? "border-brand-500 bg-brand-50 text-brand-700 font-medium"
                    : "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Pricing + experience */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Starting price (₹)</label>
            <input
              type="number"
              min={0}
              value={form.startingPrice}
              onChange={(e) => set("startingPrice", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Experience (years)</label>
            <input
              type="number"
              min={0}
              max={60}
              value={form.experience}
              onChange={(e) => set("experience", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Service radius (km)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={form.serviceRadius}
              onChange={(e) => set("serviceRadius", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {/* Location */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Service area</label>
            <input
              value={form.serviceArea}
              onChange={(e) => set("serviceArea", e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Razorpay linked-account ID (direct payouts)</label>
            <input
              value={form.razorpayAccountId}
              onChange={(e) => set("razorpayAccountId", e.target.value.trim())}
              className={inputCls}
              placeholder="acc_xxxxxxxxxxxx (optional)"
            />
            <p className="text-[11px] text-zinc-400 mt-1">
              Paste the linked-account ID from your Razorpay Route dashboard. When set, your
              85% share is transferred straight to your bank on every online payment.
            </p>
          </div>
          <div>
            <label className={labelCls}>Longitude</label>
            <input
              type="number"
              step="any"
              value={form.lng}
              onChange={(e) => set("lng", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Latitude</label>
            <input
              type="number"
              step="any"
              value={form.lat}
              onChange={(e) => set("lat", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {/* Availability */}
        <div>
          <label className={labelCls}>Working days</label>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((day, i) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleIn("days", i)}
                className={`px-3.5 py-2 rounded-lg border text-sm transition-colors ${
                  form.days.includes(i)
                    ? "border-brand-500 bg-brand-50 text-brand-700 font-medium"
                    : "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className={labelCls}>Start time</label>
            <input
              type="time"
              value={form.startTime}
              onChange={(e) => set("startTime", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>End time</label>
            <input
              type="time"
              value={form.endTime}
              onChange={(e) => set("endTime", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Slot length (min)</label>
            <input
              type="number"
              min={15}
              step={15}
              value={form.slotMinutes}
              onChange={(e) => set("slotMinutes", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isAvailable}
            onChange={(e) => set("isAvailable", e.target.checked)}
            className="w-4 h-4 accent-brand-600"
          />
          <span className="text-sm text-zinc-700">
            I am currently available for new bookings
          </span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
      </form>

      <p className="mt-4 text-xs text-zinc-400">
        Tip: use {""}
        <Link to="/dashboard" className="text-brand-600 hover:underline">
          your dashboard
        </Link>{" "}
        to see booking requests once customers can book.
      </p>
    </div>
  );
}
