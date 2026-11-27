import { Link } from "react-router-dom";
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
      { label: "My Profile", to: null, note: "Profile editing coming next" },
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
      { label: "Earnings", to: null, note: "Coming next" },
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
  const { user, providerProfile } = useAuth();
  const card = ROLE_CARDS[user.role] || ROLE_CARDS.customer;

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
              className="bg-white rounded-xl border border-zinc-200 p-6 hover:border-brand-400 hover:shadow-md transition-all"
            >
              {inner}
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
