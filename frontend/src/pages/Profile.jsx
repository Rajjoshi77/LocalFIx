import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../services/api";
import api from "../services/api";
import Reveal from "../components/Reveal.jsx";

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [referral, setReferral] = useState(null);

  useEffect(() => {
    api
      .get("/auth/me")
      .then(({ data }) => setReferral(data.referral))
      .catch(() => {});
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
                Wallet balance: <b>₹{referral.credits}</b>
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-brand-200 mb-1">Your code</p>
              <p className="text-2xl font-mono font-bold tracking-widest bg-white/10 rounded-xl px-4 py-2">
                {referral.code || "—"}
              </p>
            </div>
          </div>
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
