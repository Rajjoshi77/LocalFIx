import { useState } from "react";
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


export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(form);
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
      <div className="relative hidden lg:block overflow-hidden">
        <img
          src="/images/hero-professionals.webp"
          alt="Trusted professionals"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/40 to-zinc-950/20" />
        <div className="absolute bottom-0 left-0 right-0 p-10 text-white">
          <p className="text-xs font-mono uppercase tracking-widest text-brand-300">
            Welcome back
          </p>
          <h2 className="mt-3 text-3xl font-display font-medium leading-tight">
            Your trusted professionals
            <br />
            are one click away.
          </h2>
          <p className="mt-3 text-zinc-300 text-sm max-w-md">
            Track your bookings, chat with providers and manage everything from
            your dashboard.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-4 py-16">
        <Reveal className="w-full max-w-md">
          <div className="mb-5"><LogoAnimated size={84} /></div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-600">
            GlobalFix account
          </span>
          <h1 className="text-4xl font-display font-medium tracking-tight text-zinc-900 mt-2">
            Login
          </h1>
          <p className="text-zinc-500 mt-2">Welcome back — pick up where you left off.</p>

          <form onSubmit={handleSubmit} className="mt-8 bg-white rounded-2xl border border-zinc-200 p-7 space-y-4 shadow-sm">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Email</label>
              <div className="relative">
                <FieldIcon name="mail" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={`${inputCls} pl-11`}
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Password</label>
              <div className="relative">
                <FieldIcon name="lock" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`${inputCls} pl-11 pr-11`}
                  placeholder="••••••••"
                />
                <EyeToggle show={showPw} onClick={() => setShowPw((s) => !s)} />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-medium disabled:opacity-60 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  Logging in…
                </>
              ) : (
                <>Login →</>
              )}
            </button>

            <p className="text-sm text-center text-zinc-500 pt-1">
              <Link to="/forgot-password" className="text-brand-600 font-medium hover:underline">
                Forgot password?
              </Link>
            </p>
            <p className="text-sm text-center text-zinc-500 pt-1">
              New to GlobalFix?{" "}
              <Link to="/register" className="text-brand-600 font-medium hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </Reveal>
      </div>
    </div>
  );
}
