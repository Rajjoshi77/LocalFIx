import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import LogoAnimated from "../components/LogoAnimated.jsx";
import { getErrorMessage } from "../services/api";
import Reveal from "../components/Reveal.jsx";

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

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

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
                { value: "customer", label: "I need a service", icon: "🏠" },
                { value: "provider", label: "I provide services", icon: "🛠️" },
              ].map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setForm({ ...form, role: r.value })}
                  className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                    form.role === r.value
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  <span className="block text-lg mb-1">{r.icon}</span>
                  {r.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Full name</label>
              <input required value={form.name} onChange={set("name")} className={inputCls} placeholder="Rahul Sharma" />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Email</label>
              <input type="email" required value={form.email} onChange={set("email")} className={inputCls} placeholder="you@example.com" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Phone</label>
                <input value={form.phone} onChange={set("phone")} className={inputCls} placeholder="9876543210" />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Area</label>
                <input value={form.area} onChange={set("area")} className={inputCls} placeholder="Navrangpura" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Password</label>
              <input type="password" required value={form.password} onChange={set("password")} className={inputCls} placeholder="At least 8 characters" />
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
              className="w-full py-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              {submitting ? "Creating account…" : "Create account"}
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
