import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import Reveal from "../components/Reveal.jsx";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 email, 2 otp+password, 3 done
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const inputCls =
    "w-full px-4 py-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-brand-500";

  const requestReset = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setInfo(data.message);
      setStep(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const doReset = async (e) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { email, code, newPassword });
      setStep(3);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">
          Account recovery
        </span>
        <h1 className="text-4xl font-display font-medium tracking-tight text-zinc-900 mt-2">
          {step === 3 ? "All set" : "Reset password"}
        </h1>
        <p className="text-zinc-500 mt-2 text-sm">
          {step === 1 && "Enter your account email — we'll send a reset code."}
          {step === 2 && `Check ${email} for the 6-digit code.`}
          {step === 3 && "Your password has been changed."}
        </p>

        <div className="mt-8 bg-white rounded-2xl border border-zinc-200 p-7 shadow-sm space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={requestReset} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                  placeholder="you@example.com"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-60 active:scale-[0.98] transition-transform"
              >
                {busy ? "Sending…" : "Send reset code"}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={doReset} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">6-digit code</label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className={`${inputCls} font-mono text-lg tracking-widest text-center`}
                  placeholder="000000"
                  inputMode="numeric"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">New password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputCls}
                  placeholder="At least 8 characters"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-60 active:scale-[0.98] transition-transform"
              >
                {busy ? "Resetting…" : "Reset password"}
              </button>
              <button
                type="button"
                onClick={requestReset}
                disabled={busy}
                className="w-full text-sm text-zinc-500 hover:text-brand-600"
              >
                Resend code
              </button>
            </form>
          )}

          {step === 3 && (
            <button
              onClick={() => navigate("/login")}
              className="w-full py-3 rounded-full bg-zinc-900 text-white font-medium hover:bg-zinc-700 active:scale-[0.98] transition-transform"
            >
              Go to login
            </button>
          )}

          <p className="text-sm text-center text-zinc-500 pt-1">
            Remembered it?{" "}
            <Link to="/login" className="text-brand-600 font-medium hover:underline">
              Back to login
            </Link>
          </p>
        </div>
      </Reveal>
    </div>
  );
}
