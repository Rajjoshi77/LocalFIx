import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { usePageTitle } from "../components/UX.jsx";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx"
import Reveal from "../components/Reveal.jsx";

const ROLE_CARDS = {
  customer: {
    title: "Customer Dashboard",
    description: "Search for services, book appointments and track your requests.",
    links: [
      {
        label: "Find Services",
        to: "/search",
        note: "Search verified providers near you and compare",
      },
      {
        label: "My Bookings",
        to: "/my-bookings",
        note: "Track requests, view status and cancel bookings",
      },
      { label: "My Profile", to: "/profile", note: "Email verification, wallet, referral code" },
    ],
  },
  provider: {
    title: "Provider Dashboard",
    description: "Manage your profile, availability, bookings and earnings.",
    links: [
      {
        label: "My Services",
        to: "/provider/profile",
        note: "Set up your business profile, pricing and availability",
      },
      {
        label: "Booking Requests",
        to: "/provider/bookings",
        note: "Accept, reject and manage incoming requests",
      },
      { label: "My Profile", to: "/profile", note: "Account details and password" },
    ],
  },
  admin: {
    title: "Admin Dashboard",
    description: "Monitor users, verify providers and manage the platform.",
    links: [
      {
        label: "Open Admin Panel",
        to: "/admin",
        note: "Users, provider verification and categories",
      },
    ],
  },
};

export default function Dashboard() {
  usePageTitle("Dashboard");
  const { user, providerProfile } = useAuth();
  const card = ROLE_CARDS[user.role] || ROLE_CARDS.customer;
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (user.role !== "provider") return;
    api
      .get("/providers/me/stats")
      .then(({ data }) => setStats(data.stats))
      .catch(() => {});
  }, [user.role]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <Reveal>
      <div className="rounded-2xl bg-brand-600 text-white p-8 shadow-sm">
        <div className="flex items-start gap-5">
          <div className="w-20 h-20 rounded-full overflow-hidden bg-white/15 grid place-items-center text-3xl font-display font-medium tracking-tight shrink-0 border-2 border-white/30">
            {providerProfile?.photo ? (
              <img
                src={providerProfile.photo}
                alt={user.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>
                {user.name
                  ?.split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase() || "U"}
              </span>
            )}
          </div>
          <div>
            <p className="text-brand-100 text-sm">Welcome back,</p>
            <h1 className="text-4xl font-display font-medium tracking-tight mt-1">{user.name}</h1>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {/* role badges */}
          <span className="px-3 py-1 rounded-full bg-white/15 capitalize">{user.role}</span>
          <span className="px-3 py-1 rounded-full bg-white/15">{user.email}</span>
          {user.address?.area && (
            <span className="px-3 py-1 rounded-full bg-white/15">
              📍 {user.address.area}, {user.address.city}
            </span>
          )}
          {user.role === "provider" && providerProfile && (
            <span className="px-3 py-1 rounded-full bg-white/15">
              Verification: <b className="capitalize">{providerProfile.verificationStatus}</b>
            </span>
          )}
        </div>
      </div>
      </Reveal>

      <p className="text-zinc-500 mt-8 mb-4">{card.description}</p>

      {user.role === "provider" && stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total jobs", value: stats.totalJobs },
            { label: "Completed", value: stats.completedJobs },
            { label: "Active now", value: stats.pendingJobs },
            { label: "Revenue (₹)", value: stats.revenue.toLocaleString("en-IN") },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-sm">
              <div className="text-3xl font-display font-medium tracking-tight text-zinc-900">{s.value}</div>
              <div className="text-xs font-mono uppercase tracking-widest text-zinc-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {card.links.map((item) => {
          const inner = (
            <>
              <h3 className="font-semibold text-zinc-900">{item.label}</h3>
              <p className="text-sm text-zinc-500 mt-2">{item.note}</p>
            </>
          );
          return item.to ? (
            <Link
              key={item.label}
              to={item.to}
              className="bg-white rounded-xl border border-zinc-200 p-6 hover:border-brand-400 hover:shadow-md hover:-translate-y-0.5 transition-all group"
            >
              {inner}
              <span className="mt-3 inline-flex items-center gap-1 text-sm text-brand-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Open →
              </span>
            </Link>
          ) : (
            <div
              key={item.label}
              className="bg-white rounded-xl border border-zinc-200 p-6 opacity-90"
            >
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}
