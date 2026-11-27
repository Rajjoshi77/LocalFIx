import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api from "../services/api";
import ProviderCard from "../components/ProviderCard.jsx";
import { findArea } from "../utils/locations.js";

const CATEGORY_ICONS = {
  zap: "⚡",
  droplets: "💧",
  wind: "❄️",
  sparkles: "✨",
  hammer: "🔨",
  paintbrush: "🎨",
};

const HOW_IT_WORKS = [
  { step: 1, title: "Choose a service", text: "Pick what you need – electrician, plumber, AC repair and more." },
  { step: 2, title: "Share your location", text: "We find verified professionals near you within your area." },
  { step: 3, title: "Compare & pick", text: "Check ratings, experience, price and availability before booking." },
  { step: 4, title: "Book a slot", text: "Choose a date and time. Track your booking until it's done." },
];

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [service, setService] = useState("");
  const [location, setLocation] = useState("Ahmedabad");
  const navigate = useNavigate();
  const [problem, setProblem] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState(null); // {name, slug, icon, matched, confidence}
  const [topPros, setTopPros] = useState([]);
  const routeLocation = useLocation();

  // Scroll to a section when arriving with a hash (e.g. from another page)
  useEffect(() => {
    if (routeLocation.hash) {
      setTimeout(() => {
        document
          .getElementById(routeLocation.hash.slice(1))
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
    }
  }, [routeLocation]);

  // Top-rated professionals
  useEffect(() => {
    api
      .get("/providers?lat=23.0225&lng=72.5714&radius=50&sort=rating")
      .then((res) => setTopPros(res.data.providers.slice(0, 3)))
      .catch(() => {});
  }, []);

  const classifyProblem = async (e) => {
    e.preventDefault();
    if (!problem.trim()) return;
    setSuggesting(true);
    setSuggestion(null);
    try {
      const res = await api.post("/services/classify", { text: problem });
      setSuggestion(res.data.suggestion);
    } catch {
      setSuggestion(null);
    } finally {
      setSuggesting(false);
    }
  };

  useEffect(() => {
    api
      .get("/services")
      .then((res) => setCategories(res.data.categories))
      .catch(() => setCategories([]));
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="relative text-white overflow-hidden">
        {/* Background image */}
        <img
          src="/images/hero-professionals.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Dark overlay so text stays readable */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-brand-950/80 to-brand-900/85" />

        <div className="relative max-w-6xl mx-auto px-4 py-20 text-center">
          <h1 className="text-4xl md:text-5xl font-bold leading-tight">
            Find Trusted Professionals
            <br />
            <span className="text-brand-200">Near You</span>
          </h1>
          <p className="mt-4 text-brand-100 max-w-2xl mx-auto">
            Electricians, plumbers, AC technicians and more – verified, rated and
            available when you need them.
          </p>

          {/* Search bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const area = findArea(location) || { lat: 23.0225, lng: 72.5714, name: location || "Ahmedabad" };
              const params = new URLSearchParams({
                lat: String(area.lat),
                lng: String(area.lng),
                area: area.name,
              });
              if (service) params.set("category", service);
              navigate(`/search?${params.toString()}`);
            }}
            className="mt-8 max-w-2xl mx-auto bg-white rounded-xl p-2 flex flex-col sm:flex-row gap-2 shadow-xl"
          >
            <select
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="flex-1 px-4 py-3 rounded-lg text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select a service…</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Your location"
              className="flex-1 px-4 py-3 rounded-lg text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 font-medium transition-colors"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* AI service assistant */}
      <section className="max-w-3xl mx-auto px-4 -mt-6 relative z-10">
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-6 h-6 rounded-lg bg-brand-600 text-white grid place-items-center text-xs font-bold">AI</span>
            <h2 className="font-semibold text-slate-900 text-sm">Not sure which service you need?</h2>
            <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-400">beta</span>
          </div>
          <form onSubmit={classifyProblem} className="flex flex-col sm:flex-row gap-2">
            <input
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="Describe your problem, e.g. 'My AC is running but not cooling'"
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={suggesting}
              className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium disabled:opacity-60"
            >
              {suggesting ? "Analyzing…" : "Get suggestion"}
            </button>
          </form>
          {suggestion && (
            <div className="mt-3 p-3 rounded-lg bg-brand-50 border border-brand-100 flex flex-wrap items-center gap-3">
              <span className="text-xl">{CATEGORY_ICONS[suggestion.icon] || "🛠️"}</span>
              <div className="text-sm">
                <span className="text-slate-600">Sounds like </span>
                <b className="text-brand-700">{suggestion.name}</b>
                <span className="text-slate-400 text-xs"> · {Math.round(suggestion.confidence * 100)}% match</span>
              </div>
              <Link
                to={`/search?category=${suggestion.slug}&lat=23.0225&lng=72.5714&area=Ahmedabad`}
                className="ml-auto text-sm px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium"
              >
                Find providers →
              </Link>
            </div>
          )}
          {problem && !suggesting && suggestion === null && (
            <p className="mt-3 text-xs text-slate-500">
              Couldn't identify a service — try mentioning keywords like “AC”, “leak”, “fan” or “paint”.
            </p>
          )}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="max-w-6xl mx-auto px-4 py-14 scroll-mt-20">
        <h2 className="text-2xl font-bold text-slate-900 text-center">
          Popular Services
        </h2>
        <p className="text-slate-500 text-center mt-2">
          What do you need help with today?
        </p>
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.length === 0
            ? [...Array(6)].map((_, i) => (
                <div key={i} className="h-44 rounded-xl bg-slate-200 animate-pulse" />
              ))
            : categories.map((c) => (
                <Link
                  key={c._id}
                  to={`/search?category=${c.slug}&lat=23.0225&lng=72.5714&area=Ahmedabad`}
                  className="group relative overflow-hidden bg-slate-900 rounded-xl border border-slate-200 hover:shadow-lg transition-all h-44 block"
                >
                  <img
                    src={c.image || `/images/categories/${c.slug}.jpg`}
                    alt={c.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/30 to-slate-900/10" />
                  <div className="relative h-full flex flex-col justify-end p-4 text-white">
                    <div className="text-2xl drop-shadow">{CATEGORY_ICONS[c.icon] || "🛠️"}</div>
                    <div className="mt-1 font-semibold">{c.name}</div>
                    <div className="text-xs text-slate-200/90 mt-0.5 line-clamp-2">{c.description}</div>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4 py-14">
          <h2 className="text-2xl font-bold text-slate-900 text-center">
            How It Works
          </h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((s) => (
              <div key={s.step} className="p-6 rounded-xl bg-slate-50 border border-slate-200">
                <div className="w-9 h-9 rounded-full bg-brand-600 text-white grid place-items-center font-bold mb-4">
                  {s.step}
                </div>
                <h3 className="font-semibold text-slate-900">{s.title}</h3>
                <p className="text-sm text-slate-500 mt-2">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Top-rated professionals */}
      <section id="top-pros" className="max-w-6xl mx-auto px-4 py-14 scroll-mt-20">
        <h2 className="text-2xl font-bold text-slate-900 text-center">
          Top-Rated Professionals
        </h2>
        <p className="text-slate-500 text-center mt-2">
          Highest rated verified providers on LocalFix
        </p>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {topPros.length === 0
            ? [...Array(3)].map((_, i) => (
                <div key={i} className="h-64 rounded-xl bg-slate-200 animate-pulse" />
              ))
            : topPros.map((p) => <ProviderCard key={p._id} provider={p} />)}
        </div>
      </section>

      {/* CTA for providers */}
      <section className="max-w-6xl mx-auto px-4 pb-14">
        <div className="rounded-2xl overflow-hidden bg-slate-900 grid grid-cols-1 md:grid-cols-2">
          <div className="relative min-h-56">
            <img
              src="/images/categories/handshake.jpg"
              alt="Trusted professionals"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-900/60 to-transparent md:bg-gradient-to-r" />
          </div>
          <div className="p-8 md:p-10 flex flex-col justify-center">
            <h2 className="text-2xl font-bold text-white">
              Are you a service professional?
            </h2>
            <p className="text-slate-300 mt-3 leading-relaxed">
              Join LocalFix to reach new customers in your area, manage bookings
              and grow your business — free to get started.
            </p>
            <Link
              to="/register"
              className="mt-6 self-start px-6 py-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium"
            >
              Register as a Provider
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
