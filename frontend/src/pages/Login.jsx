import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import LogoAnimated from "../components/LogoAnimated.jsx";
import { getErrorMessage } from "../services/api";
import Reveal from "../components/Reveal.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
          src="/images/hero-professionals.png"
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
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputCls}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={inputCls}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              {submitting ? "Logging in…" : "Login"}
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
