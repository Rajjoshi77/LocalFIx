import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const ROLE_CARDS = {
  customer: {
    title: "Customer Dashboard",
    description: "Search for services, book appointments and track your requests.",
    next: [
      { label: "Find Services", note: "Coming next – search & providers" },
      { label: "My Bookings", note: "Coming next – booking system" },
      { label: "My Profile", note: "Profile editing coming next" },
    ],
  },
  provider: {
    title: "Provider Dashboard",
    description: "Manage your profile, availability, bookings and earnings.",
    next: [
      { label: "My Services", note: "Coming next – profile & pricing" },
      { label: "Booking Requests", note: "Coming next – accept/reject" },
      { label: "Availability", note: "Coming next – working hours" },
    ],
  },
  admin: {
    title: "Admin Dashboard",
    description: "Monitor users, verify providers and manage the platform.",
    next: [
      { label: "User Management", note: "Coming next" },
      { label: "Provider Verification", note: "Coming next" },
      { label: "Platform Statistics", note: "Coming next" },
    ],
  },
};

export default function Dashboard() {
  const { user, providerProfile } = useAuth();
  const card = ROLE_CARDS[user.role] || ROLE_CARDS.customer;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="rounded-xl bg-brand-600 text-white p-8">
        <p className="text-brand-100 text-sm">Welcome back,</p>
        <h1 className="text-3xl font-bold mt-1">{user.name}</h1>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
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

      <p className="text-slate-500 mt-8 mb-4">{card.description}</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {card.next.map((item) => (
          <div
            key={item.label}
            className="bg-white rounded-xl border border-slate-200 p-6 opacity-90"
          >
            <h3 className="font-semibold text-slate-900">{item.label}</h3>
            <p className="text-sm text-slate-500 mt-2">{item.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 text-center text-sm text-slate-500">
        Week 1 foundation is live: authentication, roles and database are working.{" "}
        <Link to="/" className="text-brand-600 hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
