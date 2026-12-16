import { useEffect, useState } from "react";
import { usePageTitle, useToast } from "../components/UX.jsx";
import api, { getErrorMessage } from "../services/api"
import Reveal from "../components/Reveal.jsx";

const TABS = ["Overview", "Bookings", "Users", "Providers", "Categories", "Verifications", "Refunds", "UPI", "Payouts", "Offers"];

const STAT_CARDS = [
  { key: "totalCustomers", label: "Customers", icon: "🏠" },
  { key: "totalProviders", label: "Providers", icon: "🛠️" },
  { key: "pendingVerifications", label: "Pending Verifications", icon: "⏳" },
  { key: "totalBookings", label: "Bookings", icon: "📅" },
  { key: "estimatedRevenue", label: "Revenue (₹, completed jobs)", icon: "💰" },
  { key: "avgProviderRating", label: "Avg Provider Rating", icon: "⭐" },
];

const STATUS_LABELS = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  in_progress: "In Progress",
  completed: "Completed",
  reviewed: "Reviewed",
  cancelled: "Cancelled",
};

export default function AdminDashboard() {
  usePageTitle("Admin Panel");
  const toast = useToast();
  const [tab, setTab] = useState("Overview");
  const [refunds, setRefunds] = useState([]);
  const [upiQueue, setUpiQueue] = useState([]);
  const [payouts, setPayouts] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [banner, setBanner] = useState(null);
  const [newCoupon, setNewCoupon] = useState({ code: "", type: "flat", value: "", minOrder: "", expiresAt: "", usageLimit: "", label: "" });
  const [stats, setStats] = useState(null);
  const [bookingsByStatus, setBookingsByStatus] = useState({});
  const [topCategories, setTopCategories] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [providers, setProviders] = useState([]);
  const [verifs, setVerifs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState({ name: "", description: "", icon: "" });
  const [allBookings, setAllBookings] = useState([]);
  const [bookingStatus, setBookingStatus] = useState("");
  const [error, setError] = useState("");

  const loadDashboard = () =>
    api
      .get("/admin/dashboard")
      .then((res) => {
        setStats(res.data.stats);
        setBookingsByStatus(res.data.bookingsByStatus || {});
        setTopCategories(res.data.topCategories || []);
        setRecentBookings(res.data.recentBookings);
      })
      .catch((err) => setError(getErrorMessage(err)));

  const loadUsers = () =>
    api.get("/admin/users").then((res) => setUsers(res.data.users));

  const loadProviders = () =>
    api.get("/admin/providers").then((res) => setProviders(res.data.providers));

  const loadCategories = () =>
    api.get("/services").then((res) =>
      // admin sees all categories incl. deactivated: fetch is active-only, fine for MVP
      setCategories(res.data.categories)
    );

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadPayouts = () =>
    api.get("/payments/payouts").then((res) => setPayouts(res.data));

  const settlePayout = async (providerId, name, owed) => {
    if (!window.confirm(`Transfer ₹${owed.toLocaleString("en-IN")} to ${name} via UPI now?`)) return;
    const ref = window.prompt("UPI transfer reference (optional):", "") || "";
    try {
      const { data } = await api.post(`/payments/payouts/${providerId}/settle`, { note: ref });
      toast(data.message, "ok");
      loadPayouts().catch(() => {});
    } catch (err) {
      toast(getErrorMessage(err), "err");
    }
  };

  const loadOffers = () =>
    Promise.all([api.get("/coupons/admin/all"), api.get("/coupons/banner")]).then(([c, b]) => {
      setCoupons(c.data.coupons);
      setBanner(b.data.banner);
    });

  const createCoupon = async () => {
    try {
      const { data } = await api.post("/coupons/admin", newCoupon);
      toast(data.message, "ok");
      setNewCoupon({ code: "", type: "flat", value: "", minOrder: "", expiresAt: "", usageLimit: "", label: "" });
      loadOffers().catch(() => {});
    } catch (err) {
      toast(getErrorMessage(err), "err");
    }
  };

  const saveBanner = async (patch) => {
    try {
      const { data } = await api.patch("/coupons/admin/banner", patch);
      setBanner(data.banner);
      toast(data.message, "ok");
    } catch (err) {
      toast(getErrorMessage(err), "err");
    }
  };

  const loadUpiQueue = () =>
    api.get("/payments/upi-queue").then((res) => setUpiQueue(res.data.payments));

  const decideUpi = async (paymentId, approve) => {
    const note = approve ? "" : window.prompt("Why can't this be verified? (shared with the customer):", "") || "";
    if (!approve && !note) return;
    try {
      const { data } = await api.post(`/payments/upi/${paymentId}/decision`, { approve, adminNote: note });
      toast(data.message, "ok");
      loadUpiQueue().catch(() => {});
    } catch (err) {
      toast(getErrorMessage(err), "err");
    }
  };

  const loadRefunds = () =>
    api.get("/payments/refunds").then((res) => setRefunds(res.data.payments));

  const decideRefund = async (paymentId, approve) => {
    const note = approve
      ? window.prompt("Optional note to the customer:", "") || ""
      : window.prompt("Reason for rejecting (shared with the customer):", "") || "";
    if (approve === false && !note) return; // rejection needs a reason
    try {
      const { data } = await api.post(`/payments/refunds/${paymentId}/decision`, { approve, adminNote: note });
      toast(data.message, "ok");
      loadRefunds().catch(() => {});
    } catch (err) {
      toast(getErrorMessage(err), "err");
    }
  };

  useEffect(() => {
    if (tab === "Refunds") loadRefunds().catch((err) => setError(getErrorMessage(err)));
    if (tab === "UPI") loadUpiQueue().catch((err) => setError(getErrorMessage(err)));
    if (tab === "Payouts") loadPayouts().catch((err) => setError(getErrorMessage(err)));
    if (tab === "Offers") loadOffers().catch((err) => setError(getErrorMessage(err)));
    if (tab === "Users") loadUsers().catch((err) => setError(getErrorMessage(err)));
    if (tab === "Providers") loadProviders().catch((err) => setError(getErrorMessage(err)));
    if (tab === "Verifications")
      api
        .get("/admin/verifications")
        .then((res) => setVerifs(res.data.providers))
        .catch((err) => setError(getErrorMessage(err)));
    if (tab === "Categories") loadCategories().catch((err) => setError(getErrorMessage(err)));
    if (tab === "Bookings") loadBookings().catch((err) => setError(getErrorMessage(err)));
  }, [tab]);

  const loadBookings = (status = bookingStatus) =>
    api
      .get(`/admin/bookings${status ? `?status=${status}` : ""}`)
      .then((res) => setAllBookings(res.data.bookings))
      .catch((err) => setError(getErrorMessage(err)));

  const forceCancel = async (id) => {
    try {
      await api.patch(`/admin/bookings/${id}/cancel`);
      loadBookings();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleBlock = async (user) => {
    setError("");
    try {
      await api.patch(`/admin/users/${user._id}/block`, { isBlocked: !user.isBlocked });
      loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const reviewId = async (providerId, decision) => {
    setError("");
    try {
      await api.patch(`/admin/verifications/${providerId}`, { decision });
      setVerifs((v) => v.filter((x) => x._id !== providerId));
      loadProviders();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const setVerification = async (provider, status) => {
    setError("");
    try {
      await api.patch(`/admin/providers/${provider._id}/verify`, { verificationStatus: status });
      loadProviders();
      loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/admin/categories", newCategory);
      setNewCategory({ name: "", description: "", icon: "" });
      loadCategories();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const deactivateCategory = async (category) => {
    setError("");
    try {
      await api.delete(`/admin/categories/${category._id}`);
      loadCategories();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const th = "px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wide";
  const td = "px-4 py-3 text-sm text-zinc-700";

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <Reveal>
        <span className="text-xs font-mono uppercase tracking-widest text-brand-600">Administration</span>
        <h1 className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-2">Admin Dashboard</h1>
        <p className="text-zinc-500 mt-1 text-sm">
          Monitor the platform, verify providers and manage categories.
        </p>
      </Reveal>

      {/* Tabs */}
      <div className="mt-6 flex gap-1 border-b border-zinc-200 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t
                ? "border-brand-600 text-brand-600"
                : "border-transparent text-zinc-500 hover:text-zinc-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Overview */}
      {tab === "Overview" && (
        <>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-4">
            {(stats
              ? STAT_CARDS
              : STAT_CARDS.map((c) => ({ ...c, key: null }))
            ).map((card) => (
              <div key={card.label} className="bg-white rounded-xl border border-zinc-200 p-5">
                <div className="text-2xl">{card.icon}</div>
                <div className="text-3xl font-display font-medium tracking-tight text-zinc-900 mt-2">
                  {stats ? stats[card.key] : "…"}
                </div>
                <div className="text-sm text-zinc-500">{card.label}</div>
              </div>
            ))}
          </div>

          {/* Analytics row */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-zinc-200 p-5">
              <h3 className="font-semibold text-zinc-900 mb-3">Bookings by status</h3>
              {Object.keys(bookingsByStatus).length === 0 ? (
                <p className="text-sm text-zinc-500">No bookings yet.</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(bookingsByStatus)
                    .sort((a, b) => b[1] - a[1])
                    .map(([status, n]) => {
                      const total = stats?.totalBookings || 1;
                      return (
                        <div key={status} className="flex items-center gap-3 text-sm">
                          <span className="w-24 text-zinc-600 shrink-0">
                            {STATUS_LABELS[status] || status}
                          </span>
                          <div className="flex-1 h-2.5 rounded-full bg-zinc-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-brand-500"
                              style={{ width: `${Math.round((n / total) * 100)}%` }}
                            />
                          </div>
                          <span className="w-8 text-right font-medium text-zinc-800">{n}</span>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-zinc-200 p-5">
              <h3 className="font-semibold text-zinc-900 mb-3">Top service categories</h3>
              {topCategories.length === 0 ? (
                <p className="text-sm text-zinc-500">No bookings yet.</p>
              ) : (
                <div className="space-y-2">
                  {topCategories.map((c) => {
                    const max = topCategories[0]?.count || 1;
                    return (
                      <div key={c.name} className="flex items-center gap-3 text-sm">
                        <span className="w-28 text-zinc-600 shrink-0 truncate">{c.name}</span>
                        <div className="flex-1 h-2.5 rounded-full bg-zinc-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${Math.round((c.count / max) * 100)}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-medium text-zinc-800">{c.count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <h3 className="mt-8 font-semibold text-zinc-900">Recent bookings</h3>
          {recentBookings.length === 0 ? (
            <p className="text-sm text-zinc-500 mt-2">
              No bookings yet – they will appear here once customers start booking.
            </p>
          ) : (
            <div className="mt-2 bg-white rounded-xl border border-zinc-200 divide-y">
              {recentBookings.map((b) => (
                <div key={b._id} className={`${td} flex justify-between gap-4`}>
                  <span>
                    {b.customerId?.name || "Customer"} → {b.providerId?.businessName || "Provider"}
                  </span>
                  <span className="capitalize">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Users */}
      {tab === "Users" && (
        <div className="mt-6 bg-white rounded-xl border border-zinc-200 overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className={th}>Name</th>
                <th className={th}>Email</th>
                <th className={th}>Role</th>
                <th className={th}>Status</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className={`${td} font-medium`}>{u.name}</td>
                  <td className={td}>{u.email}</td>
                  <td className={`${td} capitalize`}>{u.role}</td>
                  <td className={td}>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        u.isBlocked
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {u.isBlocked ? "Blocked" : "Active"}
                    </span>
                  </td>
                  <td className={td}>
                    {u.role !== "admin" && (
                      <button
                        onClick={() => toggleBlock(u)}
                        className="text-sm px-3 py-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-100"
                      >
                        {u.isBlocked ? "Unblock" : "Block"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Providers */}
      {tab === "Providers" && (
        <div className="mt-6 space-y-4">
          {providers.map((p) => (
            <div
              key={p._id}
              className="bg-white rounded-xl border border-zinc-200 p-5 flex flex-wrap items-center gap-4 justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-zinc-100 grid place-items-center overflow-hidden text-xl">
                  {p.photo ? (
                    <img src={p.photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    "🛠️"
                  )}
                </div>
                <div>
                  <div className="font-semibold text-zinc-900">{p.businessName}</div>
                  <div className="text-sm text-zinc-500">
                    {p.userId?.name} · {p.userId?.email}
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    {p.categories?.map((c) => c.name).join(", ") || "No categories"} ·{" "}
                    {p.experience} yrs · ₹{p.startingPrice}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                    p.verificationStatus === "approved"
                      ? "bg-green-100 text-green-700"
                      : p.verificationStatus === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {p.verificationStatus}
                </span>
                {p.verificationStatus !== "approved" && (
                  <button
                    onClick={() => setVerification(p, "approved")}
                    className="text-sm px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white"
                  >
                    Approve
                  </button>
                )}
                {p.verificationStatus !== "rejected" && (
                  <button
                    onClick={() => setVerification(p, "rejected")}
                    className="text-sm px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50"
                  >
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Categories */}
      {tab === "Bookings" && (
        <div className="mt-6">
          <div className="flex flex-wrap gap-2 mb-4">
            {["", "pending", "accepted", "in_progress", "completed", "cancelled", "rejected"].map((s) => (
              <button
                key={s || "all"}
                onClick={() => {
                  setBookingStatus(s);
                  loadBookings(s);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                  bookingStatus === s
                    ? "bg-brand-600 text-white"
                    : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {s || "All"}
              </button>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-zinc-200 overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className={th}>Customer</th>
                  <th className={th}>Provider</th>
                  <th className={th}>Date</th>
                  <th className={th}>Slot</th>
                  <th className={th}>Status</th>
                  <th className={th}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {allBookings.map((b) => (
                  <tr key={b._id}>
                    <td className={`${td} font-medium`}>{b.customerId?.name}</td>
                    <td className={td}>{b.providerId?.businessName}</td>
                    <td className={td}>{new Date(b.serviceDate).toLocaleDateString()}</td>
                    <td className={td}>{b.timeSlot}</td>
                    <td className={td}>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                        {b.status}
                      </span>
                    </td>
                    <td className={td}>
                      {!["completed", "reviewed", "cancelled", "rejected"].includes(b.status) ? (
                        <button
                          onClick={() => forceCancel(b._id)}
                          className="text-sm px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                        >
                          Force cancel
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

            {tab === "Verifications" && (
        <Reveal className="mt-6 space-y-3">
          {verifs.length === 0 ? (
            <p className="text-sm text-zinc-500 bg-white rounded-xl border border-zinc-200 p-6 text-center">
              No pending ID verifications. 🎉
            </p>
          ) : (
            verifs.map((v) => (
              <div key={v._id} className="bg-white rounded-xl border border-zinc-200 p-4 flex items-center gap-4 flex-wrap">
                <div className="min-w-[180px]">
                  <p className="font-semibold text-zinc-900 text-sm">{v.businessName}</p>
                  <p className="text-xs text-zinc-500">{v.userId?.name} · {v.userId?.email}</p>
                  <p className="text-xs text-zinc-400">{v.serviceArea}</p>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-zinc-100 text-zinc-600 border border-zinc-200">
                  {v.verification?.idDoc?.docType?.replace("_", " ")} · {v.verification?.idDoc?.maskedId}
                </span>
                {v.verification?.idDoc?.url && (
                  <a
                    href={v.verification.idDoc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-brand-600 hover:underline"
                  >
                    View document ↗
                  </a>
                )}
                <div className="ml-auto flex gap-2">
                  <button
                    onClick={() => reviewId(v._id, "verified")}
                    className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                  >
                    ✓ Verify ID
                  </button>
                  <button
                    onClick={() => reviewId(v._id, "rejected")}
                    className="px-3 py-1.5 rounded-full border border-red-300 text-red-600 text-xs font-medium hover:bg-red-50"
                  >
                    ✕ Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </Reveal>
      )}

      {tab === "Payouts" && (
        <Reveal className="mt-6">
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-white rounded-xl border border-zinc-200 p-4">
              <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">You owe providers</p>
              <p className="text-2xl font-display font-medium text-amber-600 mt-1">
                ₹{(payouts?.totalOwed ?? 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-zinc-200 p-4">
              <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">Transferred so far</p>
              <p className="text-2xl font-display font-medium text-emerald-600 mt-1">
                ₹{(payouts?.totalSettled ?? 0).toLocaleString("en-IN")}
              </p>
            </div>
          </div>
          {payouts?.payouts?.length === 0 ? (
            <p className="text-sm text-zinc-500 bg-white rounded-xl border border-zinc-200 p-6 text-center">
              🎉 All provider payouts settled.
            </p>
          ) : (
            <div className="space-y-3">
              {payouts?.payouts?.map((pr) => (
                <div key={pr.providerId} className="bg-white rounded-xl border border-zinc-200 p-4 flex items-center gap-4 flex-wrap">
                  <div className="min-w-[220px]">
                    <p className="font-semibold text-zinc-900 text-sm">{pr.businessName}</p>
                    <p className="text-xs text-zinc-500">{pr.contact}</p>
                    <p className="text-xs text-zinc-400">{pr.payments} confirmed payment{pr.payments > 1 ? "s" : ""}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-zinc-400">Owed</p>
                    <p className="text-xl font-bold text-amber-600">₹{pr.owed.toLocaleString("en-IN")}</p>
                  </div>
                  <button
                    onClick={() => settlePayout(pr.providerId, pr.businessName, pr.owed)}
                    className="ml-auto px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                  >
                    ✓ Transferred via UPI
                  </button>
                </div>
              ))}
            </div>
          )}
        </Reveal>
      )}

      {tab === "Offers" && (
        <Reveal className="mt-6 space-y-6">
          <div className="bg-white rounded-xl border border-zinc-200 p-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-display font-medium text-lg text-zinc-900">Homepage offer banner</h3>
              <button
                onClick={() => saveBanner({ active: !banner?.active })}
                disabled={!banner}
                className={`px-4 py-2 rounded-full text-xs font-medium ${banner?.active ? "bg-emerald-600 text-white" : "bg-zinc-200 text-zinc-700"}`}
              >
                {banner?.active ? "● Live — click to hide" : "○ Hidden — click to show"}
              </button>
            </div>
            {banner && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={banner.title || ""} onChange={(e) => setBanner({ ...banner, title: e.target.value })} placeholder="Banner title (e.g. Flat ₹100 off your first booking)" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm sm:col-span-2" />
                <input value={banner.subtitle || ""} onChange={(e) => setBanner({ ...banner, subtitle: e.target.value })} placeholder="Subtitle" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm sm:col-span-2" />
                <input value={banner.code || ""} onChange={(e) => setBanner({ ...banner, code: e.target.value.toUpperCase() })} placeholder="COUPON CODE" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm font-mono uppercase" />
                <button onClick={() => saveBanner({ title: banner.title, subtitle: banner.subtitle, code: banner.code })} className="px-4 py-2 rounded-full bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700">
                  Save banner
                </button>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-zinc-200 p-5">
            <h3 className="font-display font-medium text-lg text-zinc-900">New coupon</h3>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} placeholder="CODE" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm font-mono uppercase" />
              <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })} className="rounded-xl border border-zinc-300 px-3 py-2 text-sm">
                <option value="flat">₹ flat</option>
                <option value="percent">% off</option>
              </select>
              <input value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })} placeholder="Value" inputMode="numeric" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm" />
              <input value={newCoupon.minOrder} onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: e.target.value })} placeholder="Min order ₹" inputMode="numeric" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm" />
              <input value={newCoupon.maxDiscount} onChange={(e) => setNewCoupon({ ...newCoupon, maxDiscount: e.target.value })} placeholder="Max disc. ₹ (%)" inputMode="numeric" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm" />
              <input value={newCoupon.expiresAt} onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })} placeholder="Expires (YYYY-MM-DD)" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm" />
              <input value={newCoupon.usageLimit} onChange={(e) => setNewCoupon({ ...newCoupon, usageLimit: e.target.value })} placeholder="Usage limit" inputMode="numeric" className="rounded-xl border border-zinc-300 px-3 py-2 text-sm" />
              <button onClick={createCoupon} disabled={!newCoupon.code || !newCoupon.value} className="px-4 py-2 rounded-full bg-brand-600 text-white text-sm font-medium hover:bg-brand-500 disabled:opacity-50">
                Create coupon
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {coupons.length === 0 ? (
              <p className="text-sm text-zinc-500 bg-white rounded-xl border border-zinc-200 p-6 text-center">
                No coupons yet. Create one above — usable in the payment screen instantly.
              </p>
            ) : (
              coupons.map((c) => (
                <div key={c._id} className="bg-white rounded-xl border border-zinc-200 p-4 flex items-center gap-4 flex-wrap">
                  <span className="font-mono font-bold text-brand-700 tracking-widest">{c.code}</span>
                  <span className="text-sm text-zinc-700">
                    {c.type === "flat" ? `₹${c.value} off` : `${c.value}% off`}
                    {c.minOrder ? ` · min ₹${c.minOrder}` : ""}
                    {c.maxDiscount && c.type === "percent" ? ` · cap ₹${c.maxDiscount}` : ""}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {c.usedCount}/{c.usageLimit || "∞"} used{c.expiresAt ? ` · till ${new Date(c.expiresAt).toLocaleDateString("en-IN")}` : ""}
                  </span>
                  <button
                    onClick={() => api.patch(`/coupons/admin/${c._id}/toggle`).then(loadOffers)}
                    className={`ml-auto text-xs px-3 py-1.5 rounded-full ${c.active ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"}`}
                  >
                    {c.active ? "● active" : "○ off"}
                  </button>
                </div>
              ))
            )}
          </div>
        </Reveal>
      )}

      {tab === "Refunds" && (
        <Reveal className="mt-6 space-y-3">
          {refunds.length === 0 ? (
            <p className="text-sm text-zinc-500 bg-white rounded-xl border border-zinc-200 p-6 text-center">
              No refund requests. 🎉
            </p>
          ) : (
            refunds.map((p) => (
              <div key={p._id} className="bg-white rounded-xl border border-zinc-200 p-4 flex items-center gap-4 flex-wrap">
                <div className="min-w-[200px]">
                  <p className="font-semibold text-zinc-900 text-sm">
                    ₹{p.amount.toLocaleString("en-IN")} · {p.providerId?.businessName || "—"}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {p.customerId?.name} · {p.customerId?.email}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {p.method === "razorpay" ? "Razorpay" : p.method} · {p.refund?.requestedAt ? new Date(p.refund.requestedAt).toLocaleDateString("en-IN") : ""}
                  </p>
                </div>
                <p className="text-sm text-zinc-600 flex-1 min-w-[220px]">
                  {p.refund?.reason}
                </p>
                {p.refund?.status === "requested" ? (
                  <div className="ml-auto flex gap-2">
                    <button
                      onClick={() => decideRefund(p._id, true)}
                      className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                    >
                      ✓ Approve & refund
                    </button>
                    <button
                      onClick={() => decideRefund(p._id, false)}
                      className="px-3 py-1.5 rounded-full border border-red-300 text-red-600 text-xs font-medium hover:bg-red-50"
                    >
                      ✕ Reject
                    </button>
                  </div>
                ) : (
                  <span className={`ml-auto text-xs px-3 py-1.5 rounded-full ${
                    p.refund?.status === "processed"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-600"
                  }`}>
                    {p.refund?.status === "processed" ? `✓ Refunded ${p.refund?.razorpayRefundId ? "· " + p.refund.razorpayRefundId.slice(0, 14) + "…" : ""}` : "✕ Rejected"}
                  </span>
                )}
              </div>
            ))
          )}
        </Reveal>
      )}

      {tab === "UPI" && (
        <Reveal className="mt-6 space-y-3">
          {upiQueue.length === 0 ? (
            <p className="text-sm text-zinc-500 bg-white rounded-xl border border-zinc-200 p-6 text-center">
              No direct UPI payments yet.
            </p>
          ) : (
            upiQueue.map((p) => (
              <div key={p._id} className="bg-white rounded-xl border border-zinc-200 p-4 flex items-center gap-4 flex-wrap">
                <div className="min-w-[200px]">
                  <p className="font-semibold text-zinc-900 text-sm">
                    ₹{p.amount.toLocaleString("en-IN")} · {p.providerId?.businessName || "—"}
                  </p>
                  <p className="text-xs text-zinc-500">{p.customerId?.name} · {p.customerId?.email}</p>
                  <p className="text-xs text-zinc-400">
                    {p.upi?.submittedAt ? new Date(p.upi.submittedAt).toLocaleString("en-IN") : "no UTR yet"}
                  </p>
                </div>
                <span className="text-xs px-3 py-1.5 rounded-full bg-zinc-100 text-zinc-700 font-mono">
                  UTR: {p.upi?.utr || "—"}
                </span>
                {p.status === "created" ? (
                  <div className="ml-auto flex gap-2">
                    {p.upi?.utr ? (
                      <>
                        <button
                          onClick={() => decideUpi(p._id, true)}
                          className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                        >
                          ✓ Money received
                        </button>
                        <button
                          onClick={() => decideUpi(p._id, false)}
                          className="px-3 py-1.5 rounded-full border border-red-300 text-red-600 text-xs font-medium hover:bg-red-50"
                        >
                          ✕ Can't verify
                        </button>
                      </>
                    ) : (
                      <span className="text-xs px-3 py-1.5 rounded-full bg-amber-50 text-amber-700">⏳ waiting for UTR</span>
                    )}
                  </div>
                ) : (
                  <span className={`ml-auto text-xs px-3 py-1.5 rounded-full ${
                    p.status === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                  }`}>
                    {p.status === "paid" ? "✓ Confirmed" : "✕ Rejected"}
                  </span>
                )}
              </div>
            ))
          )}
        </Reveal>
      )}

      {tab === "Categories" && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={addCategory} className="bg-white rounded-xl border border-zinc-200 p-5 space-y-3">
            <h3 className="font-semibold text-zinc-900">Add category</h3>
            <input
              required
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              placeholder="Category name"
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              value={newCategory.description}
              onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
              placeholder="Description"
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <input
              value={newCategory.icon}
              onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })}
              placeholder="Icon name (e.g. zap, hammer)"
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium"
            >
              Add category
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-xl border border-zinc-200 divide-y">
            {categories.map((c) => (
              <div key={c._id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-zinc-900">{c.name}</div>
                  <div className="text-sm text-zinc-500">{c.description}</div>
                </div>
                <button
                  onClick={() => deactivateCategory(c)}
                  className="text-sm px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 shrink-0"
                >
                  Deactivate
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
