import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import LogoAnimated from "../components/LogoAnimated.jsx";
import { getErrorMessage } from "../services/api";
import Reveal from "../components/Reveal.jsx";
const FieldIcon = ({ name }) => {
  const paths = {
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />,
    lock: <><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
    home: <path d="M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5" />,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400">
      {paths[name]}
    </svg>
  );
};

const EyeToggle = ({ show, onClick }) => (
  <button type="button" onClick={onClick} tabIndex={-1}
    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-zinc-100 grid place-items-center text-zinc-400 hover:text-zinc-600 transition-colors"
    aria-label={show ? "Hide password" : "Show password"}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
      {show
        ? <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" /><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" /></>
        : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" /><circle cx="12" cy="12" r="3" /></>}
    </svg>
  </button>
);


export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "customer",
    area: "",
    referralCode: searchParams.get("ref") || "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const pwScore = (() => {
    const p = form.password;
    if (!p) return -1;
    let s = 0;
    if (p.length >= 8) s++;
    if (p.length >= 12) s++;
    if (/[0-9]/.test(p) && /[a-zA-Z]/.test(p)) s++;
    if (/[^a-zA-Z0-9]/.test(p)) s++;
    return s; // 0..4
  })();
  const pwMeta = [
    { label: "Too weak", color: "bg-red-500" },
    { label: "Weak", color: "bg-orange-500" },
    { label: "Fair", color: "bg-amber-500" },
    { label: "Good", color: "bg-lime-500" },
    { label: "Strong", color: "bg-green-500" },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full px-4 py-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-brand-500";

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-2">
      {/* Image panel */}
      <div className="relative hidden lg:block overflow-hidden order-last">
        <img
          src="/images/categories/handshake.jpg"
          alt="Join GlobalFix"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/40 to-zinc-950/20" />
        <div className="absolute bottom-0 left-0 right-0 p-10 text-white">
          <p className="text-xs font-mono uppercase tracking-widest text-brand-300">
            Join GlobalFix
          </p>
          <h2 className="mt-3 text-3xl font-display font-medium leading-tight">
            Book help. Or offer it.
            <br />
            One trusted platform.
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-zinc-300">
            <li>✓ Verified professionals & real reviews</li>
            <li>✓ Slot-based booking with live availability</li>
            <li>✓ Free to get started</li>
          </ul>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-4 py-16">
        <Reveal className="w-full max-w-md">
          <span className="text-xs font-mono uppercase tracking-widest text-brand-600">
            Create account
          </span>
          <h1 className="text-4xl font-display font-medium tracking-tight text-zinc-900 mt-2">
            Sign up
          </h1>
          <div className="my-4"><LogoAnimated size={84} /></div>
          <p className="text-zinc-500 mt-2">Join GlobalFix today — it takes a minute.</p>

          <form onSubmit={handleSubmit} className="mt-8 bg-white rounded-2xl border border-zinc-200 p-7 space-y-4 shadow-sm">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* Role picker */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "customer", label: "I need a service", sub: "Book trusted pros", icon: "🏠" },
                { value: "provider", label: "I provide services", sub: "Earn on your schedule", icon: "🛠️" },
              ].map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setForm({ ...form, role: r.value })}
                  className={`p-3 rounded-xl border text-sm font-medium text-left transition-all ${
                    form.role === r.value
                      ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500"
                      : "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  <span className="block text-lg mb-1">{r.icon}</span>
                  <span className="block leading-tight">{r.label}</span>
                  <span className={`block text-[11px] mt-0.5 font-normal ${form.role === r.value ? "text-brand-600" : "text-zinc-400"}`}>{r.sub}</span>
                </button>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Full name</label>
              <div className="relative">
                <FieldIcon name="user" />
                <input required autoComplete="name" value={form.name} onChange={set("name")} className={`${inputCls} pl-11`} placeholder="Rahul Sharma" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Email</label>
              <div className="relative">
                <FieldIcon name="mail" />
                <input type="email" required autoComplete="email" value={form.email} onChange={set("email")} className={`${inputCls} pl-11`} placeholder="you@example.com" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Phone</label>
                <div className="relative">
                  <FieldIcon name="phone" />
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} className={`${inputCls} pl-11`} placeholder="98765 43210" inputMode="numeric" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Area</label>
                <div className="relative">
                  <FieldIcon name="home" />
                  <input value={form.area} onChange={set("area")} className={`${inputCls} pl-11`} placeholder="Your area" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Password</label>
              <div className="relative">
                <FieldIcon name="lock" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set("password")}
                  className={`${inputCls} pl-11 pr-11`}
                  placeholder="At least 8 characters"
                />
                <EyeToggle show={showPw} onClick={() => setShowPw((s) => !s)} />
              </div>
              {pwScore >= 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex gap-1 flex-1">
                    {[0, 1, 2, 3].map((i) => (
                      <span key={i} className={`h-1 flex-1 rounded-full ${i < pwScore ? pwMeta[pwScore].color : "bg-zinc-200"}`} />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-zinc-500">{pwMeta[pwScore].label}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">
                Referral code <span className="text-zinc-400">(optional — ₹100 for both)</span>
              </label>
              <input
                value={form.referralCode}
                onChange={set("referralCode")}
                className={`${inputCls} uppercase`}
                placeholder="e.g. RAJJU1234"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-medium disabled:opacity-60 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  Creating account…
                </>
              ) : (
                <>Create account →</>
              )}
            </button>

            <p className="text-sm text-center text-zinc-500 pt-1">
              Already have an account?{" "}
              <Link to="/login" className="text-brand-600 font-medium hover:underline">
                Login
              </Link>
            </p>
          </form>
        </Reveal>
      </div>
    </div>
  );
}
