import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { usePageTitle } from "../components/UX.jsx";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";
import StarRating from "../components/StarRating.jsx";
import TrackMap from "../components/TrackMap.jsx";
import BookingChat from "../components/BookingChat.jsx";
import { useToast } from "../components/UX.jsx";

/* ── Razorpay payment modal ── */
const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

const PaymentModal = ({ booking, onClose, onPaid }) => {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [wallet, setWallet] = useState(null);
  const [useWallet, setUseWallet] = useState(true);
  const [upiInfo, setUpiInfo] = useState(null); // {upiId, payeeName, amount, bookingRef, providerName}
  const [utr, setUtr] = useState("");
  const amount = booking.finalBill?.amount ?? booking.estimatedPrice;

  useEffect(() => {
    api
      .get("/wallet")
      .then(({ data }) => setWallet(data))
      .catch(() => {});
  }, []);

  const startUpi = async () => {
    setBusy("upi");
    setMsg({ type: "", text: "" });
    try {
      const { data } = await api.post(`/payments/upi-direct/${booking._id}`, {});
      setUpiInfo(data);
      setUtr("");
    } catch (err) {
      setMsg({ type: "err", text: getErrorMessage(err) });
    } finally {
      setBusy("");
    }
  };

  const upiLink = upiInfo
    ? `upi://pay?pa=${encodeURIComponent(upiInfo.upi.upiId)}&pn=${encodeURIComponent(upiInfo.upi.payeeName)}&am=${upiInfo.amount}&cu=INR&tn=${encodeURIComponent("GlobalFix " + upiInfo.bookingRef)}`
    : "";

  const submitUtr = async () => {
    setBusy("utr");
    try {
      const { data } = await api.post(`/payments/upi-direct/${booking._id}/utr`, { utr });
      toast(data.message, "ok");
      setUpiInfo(null);
      setMsg({ type: "ok", text: data.message });
      setTimeout(onPaid, 1200);
    } catch (err) {
      setMsg({ type: "err", text: getErrorMessage(err) });
    } finally {
      setBusy("");
    }
  };

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const walletUse = wallet && useWallet ? Math.min(wallet.balance, amount) : 0;
  const payable = Math.round((amount - walletUse) * 100) / 100;

  const payOnline = async () => {
    setBusy("online");
    setMsg({ type: "", text: "" });
    try {
      const { data: order } = await api.post(`/payments/create-order/${booking._id}`, {
        useWallet: walletUse,
      });

      if (order.mode === "sandbox") {
        // No Razorpay keys configured — simulate the payment
        const { data } = await api.post(`/payments/mock-pay/${booking._id}`, {
          useWallet: walletUse,
        });
        toast("Payment successful — thanks!", "ok");
        setMsg({ type: "ok", text: data.message });
        setTimeout(onPaid, 900);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error("Could not load Razorpay checkout");

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "GlobalFix",
        description: `Payment to ${order.booking.providerName}`,
        order_id: order.orderId,
        prefill: { name: order.customer.name, email: order.customer.email },
        theme: { color: "#2563eb" },
        handler: async (response) => {
          try {
            await api.post("/payments/verify", response);
            toast("Payment successful — thanks!", "ok");
            setMsg({ type: "ok", text: "Payment successful ✓" });
            setTimeout(onPaid, 900);
          } catch (err) {
            setMsg({ type: "err", text: getErrorMessage(err) });
          }
        },
        modal: { ondismiss: () => setMsg({ type: "err", text: "Payment cancelled" }) },
      });
      rzp.open();
    } catch (err) {
      setMsg({ type: "err", text: getErrorMessage(err) });
    } finally {
      setBusy("");
    }
  };

  const payCash = async () => {
    setBusy("cash");
    try {
      const { data } = await api.post(`/payments/cash/${booking._id}`, {
        useWallet: walletUse,
      });
      toast("Cash payment recorded", "ok");
      setMsg({ type: "ok", text: data.message });
      setTimeout(onPaid, 900);
    } catch (err) {
      setMsg({ type: "err", text: getErrorMessage(err) });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl border border-zinc-200 p-6 w-full max-w-sm max-h-[88dvh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-brand-600">Payment</p>
            <h3 className="font-display font-medium text-xl text-zinc-900 mt-1">₹{amount.toLocaleString("en-IN")}</h3>
            <p className="text-sm text-zinc-500 mt-0.5">{booking.providerId?.businessName}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-zinc-100 text-zinc-500 grid place-items-center">
            ✕
          </button>
        </div>

        {msg.text && (
          <p className={`mt-3 text-sm p-3 rounded-xl ${
            msg.type === "ok"
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}>
            {msg.text}
          </p>
        )}

        {wallet && wallet.balance > 0 && (
          <label className="mt-3 flex items-center gap-3 p-3 rounded-xl bg-brand-50 border border-brand-200 cursor-pointer">
            <input
              type="checkbox"
              checked={useWallet}
              onChange={(e) => setUseWallet(e.target.checked)}
              className="w-4 h-4 accent-brand-600"
            />
            <span className="text-sm text-brand-900 flex-1">
              🎁 Use wallet credits <b>(₹{wallet.balance} available)</b>
            </span>
            {walletUse > 0 && (
              <span className="text-sm font-semibold text-brand-700">−₹{walletUse}</span>
            )}
          </label>
        )}

        {walletUse > 0 && (
          <p className="mt-2 text-xs text-zinc-500 flex justify-between px-1">
            <span>Total ₹{amount} − wallet ₹{walletUse}</span>
            <b className="text-zinc-800">You pay ₹{payable}</b>
          </p>
        )}

        {upiInfo ? (
          <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/60 p-4 text-center">
            <p className="text-[11px] font-mono uppercase tracking-widest text-brand-700">Pay ₹{upiInfo.amount.toLocaleString("en-IN")} to {upiInfo.upi.payeeName}</p>
            <a href={upiLink} className="block mt-2 mx-auto w-fit">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(upiLink)}`}
                alt="Scan to pay via any UPI app"
                className="w-[170px] h-[170px] rounded-lg bg-white p-1 border border-brand-100"
              />
            </a>
            <div className="mt-2 flex items-center justify-center gap-2">
              <code className="text-sm font-semibold text-zinc-900">{upiInfo.upi.upiId}</code>
              <button
                onClick={() => navigator.clipboard?.writeText(upiInfo.upi.upiId)}
                className="text-xs px-2 py-1 rounded-full bg-white border border-zinc-200 hover:bg-zinc-50"
              >
                Copy
              </button>
            </div>
            <p className="text-xs text-zinc-500 mt-1">Ref: {upiInfo.bookingRef} · scan, or open any UPI app on your phone</p>
            <input
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="Enter the 12-digit UPI reference (UTR)"
              inputMode="numeric"
              className="mt-3 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
            <div className="mt-3 flex gap-2 justify-center">
              <button onClick={() => setUpiInfo(null)} className="px-4 py-2 rounded-full text-sm text-zinc-600 hover:bg-zinc-100">
                Back
              </button>
              <button
                onClick={submitUtr}
                disabled={busy === "utr" || utr.trim().length < 8}
                className="px-5 py-2 rounded-full bg-brand-600 text-white text-sm font-medium hover:bg-brand-500 disabled:opacity-50"
              >
                {busy === "utr" ? "Submitting…" : "I've paid — submit reference"}
              </button>
            </div>
          </div>
        ) : (
          <>
        <button
          onClick={payOnline}
          disabled={!!busy}
          className="mt-4 w-full py-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-60 active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
        >
          {busy === "online" ? "Processing…" : walletUse > 0 ? `💳 Pay ₹${payable} online (UPI / Card)` : "💳 Pay online (UPI / Card)"}
        </button>
        <button
          onClick={startUpi}
          disabled={!!busy}
          className="mt-2 w-full py-3 rounded-full bg-white border border-brand-300 text-brand-700 font-medium hover:bg-brand-50 disabled:opacity-60"
        >
          {busy === "upi" ? "Opening…" : "📲 Pay via UPI QR (GPay / PhonePe / Paytm)"}
        </button>
        <button
          onClick={payCash}
          disabled={!!busy}
          className="mt-2 w-full py-3 rounded-full border border-zinc-300 text-zinc-700 font-medium hover:bg-zinc-50 disabled:opacity-60"
        >
          {busy === "cash" ? "Recording…" : "💵 I paid cash to the professional"}
        </button>
          </>
        )}
        <p className="text-[11px] text-zinc-400 text-center mt-3">
          15% platform fee is included in the final bill
        </p>
      </div>
    </div>
  );
};

/* Live elapsed timer for in-progress jobs */
const useElapsed = (startedAt) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [startedAt]);
  if (!startedAt) return null;
  const mins = Math.max(0, Math.round((now - new Date(startedAt)) / 60000));
  return mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

const TimerChip = ({ startedAt }) => {
  const elapsed = useElapsed(startedAt);
  if (!elapsed) return null;
  return (
    <span className="text-xs px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 mt-1 inline-block">
      ⏱ {elapsed}
    </span>
  );
};

/* OTP panel the customer shares with the professional */
const OtpPanel = ({ booking, onRegenerate }) => {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const type = booking.status === "accepted" ? "start" : booking.status === "in_progress" ? "end" : null;
  if (!type) return null;
  const otp = booking.otp?.[type];
  const expired = otp?.expiresAt && new Date(otp.expiresAt) < new Date();

  const regen = async () => {
    setBusy(type);
    try {
      await api.post(`/bookings/${booking._id}/otp/regenerate`, { type });
      onRegenerate();
    } catch (err) {
      toast(getErrorMessage(err), "err");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mt-4 p-4 rounded-xl bg-brand-50 border border-brand-200 flex items-center gap-4 flex-wrap">
      <div>
        <p className="text-[11px] font-mono uppercase tracking-widest text-brand-700">
          {type === "start" ? "Job Start OTP" : "Job End OTP"}
        </p>
        <p className="text-sm text-zinc-600 mt-0.5">
          {type === "start"
            ? "Share this with your professional only after they arrive"
            : "Share this only when the work is completed to your satisfaction"}
        </p>
      </div>
      <div className="text-3xl font-mono font-bold tracking-[0.3em] text-brand-700 ml-auto">
        {expired ? "expired" : otp?.code || "—"}
      </div>
      <button
        onClick={regen}
        disabled={busy === type}
        className="text-xs px-3 py-2 rounded-full border border-brand-300 text-brand-700 hover:bg-brand-100 disabled:opacity-50"
      >
        {expired || busy === type ? "New OTP" : "Regenerate"}
      </button>
    </div>
  );
};

/* Evidence strip: selfie, before/after photos, bill */
const EvidenceStrip = ({ booking }) => {
  const photos = [
    ...(booking.photos?.before || []).map((p) => ({ src: p, tag: "Before" })),
    ...(booking.photos?.after || []).map((p) => ({ src: p, tag: "After" })),
  ];
  if (photos.length === 0 && !booking.finalBill) return null;
  return (
    <div className="mt-4 flex items-center gap-3 flex-wrap">
      {booking.identitySelfie && (
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <span className="w-7 h-7 rounded-full overflow-hidden border border-green-300">
            <img src={booking.identitySelfie} alt="identity" className="w-full h-full object-cover" />
          </span>
          ID verified
        </div>
      )}
      {photos.map((p, i) => (
        <div key={i} className="text-xs text-zinc-500 flex items-center gap-1.5">
          <a href={p.src} target="_blank" rel="noreferrer" className="w-7 h-7 rounded-lg overflow-hidden border border-zinc-200 block">
            <img src={p.src} alt={p.tag} className="w-full h-full object-cover" />
          </a>
          {p.tag}
        </div>
      ))}
      {booking.finalBill && (
        <span className="text-xs px-2.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
          Bill ₹{booking.finalBill.amount}
        </span>
      )}
      {booking.arrival?.verified && (
        <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
          ✓ Arrival verified{booking.arrival.distanceKm != null ? ` (${booking.arrival.distanceKm} km)` : ""}
        </span>
      )}
      {booking.timer?.flaggedFast && (
        <span className="text-xs px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          ⚠ Duration under review
        </span>
      )}
    </div>
  );
};

/* Compact progress stepper for active bookings */
const Stepper = ({ status }) => {
  const steps = ["Requested", "Confirmed", "In progress", "Done"];
  const idx = { pending: 0, accepted: 1, in_progress: 2, completed: 3, reviewed: 3 }[status];
  if (idx == null) return null;
  return (
    <div className="mt-4 flex items-center">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center flex-1 last:flex-none min-w-0">
          <div className={`flex items-center gap-1.5 shrink-0 ${i <= idx ? "" : "opacity-40"}`}>
            <span className={`w-5 h-5 rounded-full grid place-items-center text-[10px] font-bold shrink-0 ${i <= idx ? "bg-brand-600 text-white" : "bg-zinc-200 text-zinc-400"}`}>
              {i < idx ? "✓" : i + 1}
            </span>
            <span className={`text-[11px] font-medium hidden sm:inline ${i <= idx ? "text-zinc-800" : "text-zinc-400"}`}>
              {s}
            </span>
          </div>
          {i < steps.length - 1 && <div className={`h-0.5 flex-1 mx-1.5 rounded-full ${i < idx ? "bg-brand-500" : "bg-zinc-200"}`} />}
        </div>
      ))}
    </div>
  );
};

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-700",
  accepted: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
  in_progress: "bg-purple-100 text-purple-700",
  completed: "bg-green-100 text-green-700",
  reviewed: "bg-green-100 text-green-700",
  cancelled: "bg-zinc-100 text-zinc-500",
};
const STATUS_LABELS = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  in_progress: "In Progress",
  completed: "Completed",
  reviewed: "Reviewed",
  cancelled: "Cancelled",
};

export const StatusBadge = ({ status }) => (
  <span
    className={`px-2.5 py-1 rounded-full text-xs font-medium ${
      STATUS_STYLES[status] || "bg-zinc-100 text-zinc-500"
    }`}
  >
    {STATUS_LABELS[status] || status}
  </span>
);

export default function MyBookings() {
  usePageTitle("My Bookings");
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [reviewFor, setReviewFor] = useState(null); // booking id
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: "" });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [payFor, setPayFor] = useState(null);
  const [paymentsByBooking, setPaymentsByBooking] = useState({});
  const [refundFor, setRefundFor] = useState(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundBusy, setRefundBusy] = useState(false);
  const [trackingFor, setTrackingFor] = useState(null);
  const [rebooking, setRebooking] = useState(null);
  const [chatFor, setChatFor] = useState(null);

  const rebook = async (id) => {
    setRebooking(id);
    setMsg({ type: "", text: "" });
    try {
      const { data } = await api.post(`/bookings/${id}/rebook`);
      setRebooking(null);
      load();
      toast(data.message, "ok");
    } catch (err) {
      setRebooking(null);
      setMsg({ type: "err", text: getErrorMessage(err) });
    }
  };

  const submitRefund = async () => {
    if (!refundFor) return;
    setRefundBusy(true);
    try {
      const { data } = await api.post(`/payments/booking/${refundFor}/refund-request`, {
        reason: refundReason,
      });
      toast(data.message, "ok");
      setRefundFor(null);
      setRefundReason("");
      load();
    } catch (err) {
      toast(getErrorMessage(err), "err");
    } finally {
      setRefundBusy(false);
    }
  };

  const load = () => {
    api
      .get("/bookings/my")
      .then((res) => setBookings(res.data.bookings))
      .catch((err) => setError(getErrorMessage(err)));
    api
      .get("/payments/my")
      .then((res) =>
        setPaymentsByBooking(
          Object.fromEntries(res.data.payments.map((p) => [p.bookingId?._id || p.bookingId, p]))
        )
      )
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  // Live statuses: poll while any booking is active, refresh on tab focus
  useEffect(() => {
    if (!bookings?.some((b) => ["pending", "accepted", "in_progress"].includes(b.status))) return;
    const t = setInterval(load, 25000);
    return () => clearInterval(t);
  }, [bookings]);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") load();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);

  const openReview = (booking) => {
    setReviewFor(booking._id);
    setReviewForm({ rating: 0, comment: "" });
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setError("");
    if (!reviewForm.rating) {
      setError("Please select a star rating");
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post("/reviews", {
        bookingId: reviewFor,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      setReviewFor(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    setError("");
    try {
      await api.patch(`/bookings/${id}/cancel`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Your activity</span>
        <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-2">My Bookings</h1>
        <p className="text-zinc-500 mt-1 text-sm">Track your upcoming and past service requests.</p>
      </Reveal>

      {(error || msg.text) && (
        <div className={`mt-4 p-3 rounded-lg border text-sm flex flex-wrap items-center gap-3 ${
          msg.type === "ok"
            ? "bg-green-50 border-green-200 text-green-700"
            : "bg-red-50 border-red-200 text-red-700"
        }`}>
          <span className="flex-1 min-w-[200px]">{msg.text || error}</span>
          {msg.type === "ok" && msg.text?.includes("slot") && (
            <Link to="/my-bookings" className="text-xs underline">View bookings</Link>
          )}
        </div>
      )}

      {!bookings && !error && (
        <div className="mt-6 space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-zinc-200 animate-pulse" />
          ))}
        </div>
      )}

      {bookings && bookings.length === 0 && (
        <div className="mt-10 text-center">
          <div className="text-4xl">📭</div>
          <p className="mt-4 font-medium text-zinc-700">No bookings yet</p>
          <Link
            to="/search"
            className="inline-block mt-4 px-6 py-2.5 rounded-full bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium"
          >
            Find a service
          </Link>
        </div>
      )}

      {refundFor && (
        <div className="fixed inset-0 z-50 bg-zinc-950/50 flex items-center justify-center p-4" onClick={() => setRefundFor(null)}>
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-[11px] font-mono uppercase tracking-widest text-brand-600">Refund request</p>
            <h3 className="font-display font-medium text-xl text-zinc-900 mt-1">Request a refund</h3>
            <p className="text-sm text-zinc-500 mt-1">
              Tell us what went wrong — our team reviews every request. Approved refunds go back to
              your original payment method (3–5 working days).
            </p>
            <textarea
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              rows={4}
              maxLength={500}
              placeholder="e.g. The professional cancelled after I paid / service was incomplete…"
              className="mt-3 w-full rounded-xl border border-zinc-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
            />
            <div className="mt-4 flex gap-2 justify-end">
              <button onClick={() => setRefundFor(null)} className="px-4 py-2 rounded-full text-sm text-zinc-600 hover:bg-zinc-100">
                Cancel
              </button>
              <button
                onClick={submitRefund}
                disabled={refundBusy || refundReason.trim().length < 10}
                className="px-5 py-2 rounded-full bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 disabled:opacity-50"
              >
                {refundBusy ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </div>
        </div>
      )}

      {payFor && (
        <PaymentModal
          booking={payFor}
          onClose={() => setPayFor(null)}
          onPaid={() => {
            setPayFor(null);
            load();
          }}
        />
      )}

      <div className="mt-6 space-y-3">
        {bookings?.map((b) => (
          <div key={b._id} className="bg-white rounded-xl border border-zinc-200 p-5">
            <div className="flex flex-wrap items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-100 to-brand-300 border border-brand-200 overflow-hidden grid place-items-center shrink-0">
                {b.providerId?.photo ? (
                  <img src={b.providerId.photo} alt="" loading="lazy" className="w-full h-full object-cover" />
                ) : (
                  <span className="font-bold text-brand-700 text-sm">
                    {(b.providerId?.businessName || "P").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-zinc-900">
                    {b.providerId?.businessName || "Provider"}
                  </h3>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-sm text-zinc-500 mt-1">
                  {b.categoryId?.name} · 📅 {fmtDate(b.serviceDate)} · 🕐 {b.timeSlot.replace("-", " – ")}
                </p>
                <p className="text-sm text-zinc-600 mt-1">📍 {b.address}</p>
                {b.problemDescription && (
                  <p className="text-sm text-zinc-500 mt-1">“{b.problemDescription}”</p>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs text-zinc-400">
                  {b.paymentStatus === "online" ? "Paid online" : b.paymentStatus === "cash" ? "Paid cash" : b.finalBill ? "Final bill" : "Estimated"}
                </div>
                <div className={`font-bold ${b.paymentStatus !== "unpaid" && b.finalBill ? "text-green-600" : "text-zinc-900"}`}>
                  ₹{b.finalBill?.amount ?? b.estimatedPrice}
                </div>
                {b.status === "in_progress" && <TimerChip startedAt={b.timer?.startedAt} />}
              </div>
            </div>

            <Stepper status={b.status} />

            {/* OTP sharing + evidence */}
            <OtpPanel booking={b} onRegenerate={load} />
            <EvidenceStrip booking={b} />

            {/* Live provider tracking */}
            {trackingFor === b._id && [
              "accepted",
              "in_progress",
            ].includes(b.status) && (
              <TrackMap bookingId={b._id} onClose={() => setTrackingFor(null)} />
            )}

            {/* In-job chat with the provider */}
            {chatFor === b._id && ["accepted", "in_progress"].includes(b.status) && (
              <BookingChat bookingId={b._id} />
            )}

            <div className="mt-4 flex gap-2 justify-end">
              {["accepted", "in_progress"].includes(b.status) && (
                <button
                  onClick={() => setTrackingFor(trackingFor === b._id ? null : b._id)}
                  className={`inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full font-medium transition-all active:scale-[0.98] ${
                    trackingFor === b._id
                      ? "bg-gradient-to-r from-emerald-600 to-green-500 text-white shadow-sm shadow-green-600/20"
                      : "bg-brand-600 hover:bg-brand-500 text-white shadow-sm shadow-brand-600/20"
                  }`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {trackingFor === b._id ? "Hide map" : "Track live"}
                </button>
              )}
              {["accepted", "in_progress"].includes(b.status) && (
                <button
                  onClick={() => setChatFor(chatFor === b._id ? null : b._id)}
                  className={`inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full font-medium transition-all active:scale-[0.98] ${
                    chatFor === b._id
                      ? "bg-zinc-900 text-white"
                      : "bg-white border border-zinc-300 text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
                  }`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
                  </svg>
                  {chatFor === b._id ? "Close chat" : "Message"}
                </button>
              )}
              {["completed", "reviewed"].includes(b.status) && b.paymentStatus === "unpaid" && (
                <button
                  onClick={() => setPayFor(b)}
                  className="text-sm px-4 py-2 rounded-full bg-green-600 hover:bg-green-700 text-white font-medium"
                >
                  💳 Pay ₹{(b.finalBill?.amount ?? b.estimatedPrice).toLocaleString("en-IN")}
                </button>
              )}
              {(() => {
                const pay = paymentsByBooking[b._id];
                if (!pay) return null;
                if (pay.status === "created" && pay.method === "cash")
                  return <span className="text-sm px-4 py-2 rounded-full bg-amber-50 text-amber-700 border border-amber-200">⏳ Waiting for the professional to confirm cash</span>;
                if (pay.status === "created" && pay.method === "upi_direct")
                  return <span className="text-sm px-4 py-2 rounded-full bg-amber-50 text-amber-700 border border-amber-200">⏳ Verifying your UPI payment (UTR {pay.upi?.utr})</span>;
                if (pay.status === "failed" && pay.method === "cash")
                  return <span className="text-sm px-4 py-2 rounded-full bg-red-50 text-red-700 border border-red-200">Cash claim disputed — please settle or pay online</span>;
                return null;
              })()}
              {b.paymentStatus !== "unpaid" && ["completed", "reviewed"].includes(b.status) && (() => {
                const pay = paymentsByBooking[b._id];
                if (!pay || pay.status !== "paid") return null;
                if (pay.refund?.status === "requested")
                  return <span className="text-sm px-4 py-2 rounded-full bg-amber-50 text-amber-700 border border-amber-200">⏳ Refund requested</span>;
                if (pay.refund?.status === "processed")
                  return <span className="text-sm px-4 py-2 rounded-full bg-zinc-100 text-zinc-600">↩ Refunded</span>;
                if (pay.refund?.status === "rejected")
                  return <span className="text-sm px-4 py-2 rounded-full bg-red-50 text-red-700 border border-red-200">Refund declined</span>;
                if (pay.method === "razorpay" || pay.method === "mock")
                  return (
                    <button
                      onClick={() => { setRefundFor(b._id); setRefundReason(""); }}
                      className="text-sm px-4 py-2 rounded-full bg-white border border-zinc-300 text-zinc-700 hover:border-red-300 hover:text-red-600 transition-colors"
                    >
                      ↩ Request refund
                    </button>
                  );
                return null;
              })()}
              {b.status === "completed" && (
                <button
                  onClick={() => openReview(b)}
                  className="text-sm px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium"
                >
                  ⭐ Rate this service
                </button>
              )}
              {b.status === "reviewed" && (
                <span className="text-sm px-4 py-2 rounded-full bg-green-50 text-green-700">
                  ✓ Thanks for your feedback
                </span>
              )}
              {["completed", "reviewed", "cancelled", "rejected"].includes(b.status) && (
                <button
                  onClick={() => rebook(b._id)}
                  disabled={rebooking === b._id}
                  className="text-sm px-4 py-2 rounded-full bg-zinc-900 text-white font-medium hover:bg-zinc-700 disabled:opacity-60"
                >
                  {rebooking === b._id ? "Re-booking…" : "🔁 Re-book"}
                </button>
              )}
              {b.status === "pending" && (
                <button
                  onClick={() => cancel(b._id)}
                  className="text-sm px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50"
                >
                  Cancel booking
                </button>
              )}
            </div>

            {reviewFor === b._id && (
              <form
                onSubmit={submitReview}
                className="mt-4 p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-zinc-700">Your rating:</span>
                  <StarRating
                    value={reviewForm.rating}
                    onChange={(n) => setReviewForm({ ...reviewForm, rating: n })}
                  />
                </div>
                <textarea
                  rows={2}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="How was the service? (optional)"
                  maxLength={1000}
                  className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setReviewFor(null)}
                    className="text-sm px-3 py-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="text-sm px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-60"
                  >
                    {submittingReview ? "Submitting…" : "Submit review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
