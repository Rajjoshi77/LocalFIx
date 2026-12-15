import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../services/api";
import { usePageTitle, useToast } from "../components/UX.jsx";
import { referralMessage, shareOnWhatsApp } from "../utils/share.js";
import api from "../services/api";
import Reveal from "../components/Reveal.jsx";

export default function Profile() {
  usePageTitle("My Profile");
  const toast = useToast();
  const { user, updateUser } = useAuth();
  const [referral, setReferral] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [referrals, setReferrals] = useState(null);
  const [copied, setCopied] = useState(false);

  const shareReferral = () => {
    if (!referral?.code) return;
    shareOnWhatsApp(referralMessage(referral.code));
  };

  const copyReferral = async () => {
    const link = `${window.location.origin}/register?ref=${referral?.code || ""}`;
    const text = referralMessage(referral?.code);
    try {
      await navigator.clipboard.writeText(`${text}\n${link}`);
      setCopied(true);
      toast("Referral message copied", "ok");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard blocked (http or permissions) — open WhatsApp instead
      shareOnWhatsApp(text);
    }
  };

  useEffect(() => {
    api
      .get("/auth/me")
      .then(({ data }) => setReferral(data.referral))
      .catch(() => {});
    api.get("/wallet").then(({ data }) => setWallet(data)).catch(() => {});
    api.get("/wallet/referrals").then(({ data }) => setReferrals(data)).catch(() => {});
  }, []);
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    area: user?.address?.area || "",
  });
  const [pwd, setPwd] = useState({ currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [pwdMsg, setPwdMsg] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyMsg, setVerifyMsg] = useState("");
  const [verifying, setVerifying] = useState(false);

  const resendVerification = async () => {
    setVerifyMsg("");
    try {
      const { data } = await api.post("/auth/resend-verification");
      setVerifyMsg(data.message);
    } catch (err) {
      setVerifyMsg(getErrorMessage(err));
    }
  };

  const verifyEmail = async () => {
    setVerifyMsg("");
    setVerifying(true);
    try {
      await api.post("/auth/verify-email", { code: verifyCode });
      updateUser({ emailVerified: true });
      setVerifyMsg("");
    } catch (err) {
      setVerifyMsg(getErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  const inputCls =
    "w-full px-4 py-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-brand-500";

  const saveProfile = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    setSaving(true);
    try {
      const { data } = await api.put("/auth/profile", form);
      updateUser(data.user);
      setMsg({ type: "ok", text: "Profile updated successfully" });
    } catch (err) {
      setMsg({ type: "err", text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: "", text: "" });
    setSavingPwd(true);
    try {
      await api.put("/auth/change-password", pwd);
      setPwd({ currentPassword: "", newPassword: "" });
      setPwdMsg({ type: "ok", text: "Password changed successfully" });
    } catch (err) {
      setPwdMsg({ type: "err", text: getErrorMessage(err) });
    } finally {
      setSavingPwd(false);
    }
  };

  const Notice = ({ m }) =>
    m.text ? (
      <div
        className={`p-3 rounded-xl text-sm ${
          m.type === "ok"
            ? "bg-green-50 border border-green-200 text-green-700"
            : "bg-red-50 border border-red-200 text-red-700"
        }`}
      >
        {m.text}
      </div>
    ) : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">
          Account settings
        </span>
        <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-2">
          My Profile
        </h1>
        <p className="text-zinc-500 mt-1 text-sm">
          Manage your account details and security.
        </p>
      </Reveal>

      {user && !user.emailVerified && (
        <Reveal className="mt-6 bg-amber-50 border border-amber-200 rounded-2xl p-6">
          <h2 className="font-semibold text-amber-800 mb-1">📧 Verify your email</h2>
          <p className="text-sm text-amber-700">
            A 6-digit code was sent to <b>{user.email}</b>. Enter it below to secure your account.
          </p>
          {verifyMsg && <p className="text-sm text-amber-700 mt-2">{verifyMsg}</p>}
          <div className="mt-3 flex gap-2 flex-wrap">
            <input
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              inputMode="numeric"
              className="w-40 px-4 py-2.5 rounded-xl border border-amber-300 font-mono text-lg tracking-widest text-center focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={verifyEmail}
              disabled={verifying || verifyCode.length !== 6}
              className="px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium disabled:opacity-60"
            >
              {verifying ? "Verifying…" : "Verify email"}
            </button>
            <button
              onClick={resendVerification}
              className="px-5 py-2.5 rounded-full border border-amber-300 text-amber-800 text-sm font-medium hover:bg-amber-100"
            >
              Resend code
            </button>
          </div>
        </Reveal>
      )}

      {referral && (
        <Reveal className="mt-6 bg-gradient-to-br from-brand-600 to-brand-800 rounded-2xl p-6 text-white shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-brand-200">
                Refer & earn
              </p>
              <h2 className="font-display font-medium text-xl mt-1">
                ₹100 for you, ₹100 for a friend
              </h2>
              <p className="text-sm text-brand-100 mt-1">
                Wallet balance: <b>₹{wallet?.balance ?? referral.credits}</b>
                {referrals && referrals.friends.length > 0 && (
                  <>
                    {' '}· {referrals.friends.length} friend{referrals.friends.length > 1 ? "s" : ""} joined
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[11px] text-brand-200 mb-1">Your code</p>
                <p className="text-2xl font-mono font-bold tracking-widest bg-white/10 rounded-xl px-4 py-2">
                  {referral.code || "—"}
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={shareReferral}
              disabled={!referral.code}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1fb857] active:scale-[0.97] transition-all disabled:opacity-50 shadow-sm"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4.5 h-4.5 w-5 h-5"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.11 3.22 5.1 4.51.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35ZM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.82 9.82 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.88-9.9 9.86Zm8.42-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.44h.01c6.55 0 11.89-5.33 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41Z"/></svg>
              Share on WhatsApp
            </button>
            <button
              onClick={copyReferral}
              disabled={!referral.code}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 border border-white/25 text-white text-sm font-medium hover:bg-white/20 active:scale-[0.97] transition-all disabled:opacity-50"
            >
              {copied ? "✓ Copied" : "Copy"}
            </button>
          </div>

          {referrals && referrals.friends.length > 0 && (
            <div className="mt-5 pt-4 border-t border-white/15">
              <p className="text-[11px] font-mono uppercase tracking-widest text-brand-200 mb-2">
                Friends you brought in
              </p>
              <div className="space-y-1.5">
                {referrals.friends.slice(0, 5).map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="text-brand-50">👤 {f.name}</span>
                    <span className="text-brand-100">+₹{f.credit} earned</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Reveal>
      )}

      {wallet && (
        <Reveal className="mt-6 bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-brand-600">
                GlobalFix wallet
              </p>
              <h2 className="font-display font-medium text-2xl text-zinc-900 mt-1">
                ₹{wallet.balance.toLocaleString("en-IN")}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Auto-applied at checkout · {wallet.referralEarned > 0 ? `₹${wallet.referralEarned} earned from referrals` : "earn credits with referrals"}
              </p>
            </div>
          </div>
          {wallet.transactions.length > 0 && (
            <div className="mt-4 pt-4 border-t border-zinc-100 space-y-2">
              {wallet.transactions.slice(0, 6).map((t) => (
                <div key={t._id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="text-zinc-700">{t.note || t.source}</p>
                    <p className="text-[11px] text-zinc-400">
                      {new Date(t.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <span className={t.type === "credit" ? "text-green-600 font-medium" : "text-zinc-500 font-medium"}>
                    {t.type === "credit" ? "+" : "−"}₹{t.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Reveal>
      )}

      <Reveal className="mt-8 bg-white rounded-2xl border border-zinc-200 p-7 shadow-sm">
        <h2 className="font-semibold text-zinc-900 mb-1">Account details</h2>
        <p className="text-xs text-zinc-400 mb-5">
          Signed in as {user?.email} {user?.emailVerified ? "· ✓ verified" : "· unverified"} · role: {user?.role}
        </p>
        <Notice m={msg} />
        <form onSubmit={saveProfile} className="mt-3 space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Full name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputCls}
              minLength={2}
              maxLength={60}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputCls}
                placeholder="9876543210"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Area</label>
              <input
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                className={inputCls}
                placeholder="Navrangpura"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-2.5 rounded-full bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium disabled:opacity-60 active:scale-[0.98] transition-transform"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </Reveal>

      <Reveal className="mt-5 bg-white rounded-2xl border border-zinc-200 p-7 shadow-sm">
        <h2 className="font-semibold text-zinc-900 mb-1">Change password</h2>
        <p className="text-xs text-zinc-400 mb-5">Use at least 8 characters.</p>
        <Notice m={pwdMsg} />
        <form onSubmit={savePassword} className="mt-3 space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">
              Current password
            </label>
            <input
              type="password"
              value={pwd.currentPassword}
              onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">
              New password
            </label>
            <input
              type="password"
              value={pwd.newPassword}
              onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
              className={inputCls}
              minLength={8}
              required
            />
          </div>
          <button
            type="submit"
            disabled={savingPwd}
            className="px-7 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-700 text-white text-sm font-medium disabled:opacity-60 active:scale-[0.98] transition-transform"
          >
            {savingPwd ? "Updating…" : "Update password"}
          </button>
        </form>
      </Reveal>
    </div>
  );
}
