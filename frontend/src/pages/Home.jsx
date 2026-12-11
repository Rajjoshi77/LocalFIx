import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import ProviderCard from "../components/ProviderCard.jsx";
import Reveal from "../components/Reveal.jsx";
import Button from "../components/Button.jsx";
import {
  findArea,
  resolveCityText,
  getSmartLocation,
  saveCity,
} from "../utils/locations.js";

const CATEGORY_ICONS = {
  zap: "⚡",
  droplets: "💧",
  wind: "❄️",
  sparkles: "✨",
  hammer: "🔨",
  paintbrush: "🎨",
};

const HOW_IT_WORKS = [
  { step: "01", title: "Choose a service", text: "Pick what you need — electrician, plumber, AC repair and more." },
  { step: "02", title: "Share your location", text: "We find verified professionals near you within your area." },
  { step: "03", title: "Compare & pick", text: "Check ratings, experience, price and availability before booking." },
  { step: "04", title: "Book a slot", text: "Choose a date and time. Track your booking until it's done." },
];

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [service, setService] = useState("");
  const [city, setCity] = useState(null); // { name, lat, lng }
  const [citySearchText, setCitySearchText] = useState("");
  const navigate = useNavigate();
  const [problem, setProblem] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [topPros, setTopPros] = useState([]);

  // Scroll to a section when arriving with a hash (e.g. from another page)
  useEffect(() => {
    getSmartLocation().then((c) => {
      if (c) setCity(c);
    });
    const hash = window.location.hash;
    if (hash) {
      setTimeout(() => {
        document
          .getElementById(hash.slice(1))
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
    }
  }, []);

  // Top-rated professionals
  useEffect(() => {
    api
      .get("/providers?lat=23.0225&lng=72.5714&radius=50&sort=rating")
      .then((res) => setTopPros(res.data.providers.slice(0, 3)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api.get("/services").then((res) => setCategories(res.data.categories));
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

  const goSearch = (cityObj, slug) => {
    const c = cityObj || city;
    if (!c) {
      document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const params = new URLSearchParams({
      lat: String(c.lat),
      lng: String(c.lng),
      area: c.name,
    });
    if (slug) params.set("category", slug);
    navigate(`/search?${params.toString()}`);
  };

  const submitSearch = async (e) => {
    e.preventDefault();
    const text = citySearchText;
    if (!text.trim()) {
      goSearch();
      return;
    }
    const resolved =
      (await resolveCityText(text)) ||
      findArea(text) ||
      (city || null);
    if (!resolved) return;
    const picked = { name: resolved.name, lat: resolved.lat, lng: resolved.lng };
    saveCity(picked);
    setCity(picked);
    goSearch(picked);
  };

  return (
    <>
      {/* Hero */}
      <section className="relative text-white overflow-hidden">
        <img
          src="/images/hero-professionals.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/85 via-zinc-950/75 to-zinc-950/85" />

        <div className="relative max-w-6xl mx-auto px-4 py-24 md:py-28 text-center">
          <Reveal>
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur text-xs font-mono uppercase tracking-widest text-brand-300">
              🇮🇳 Now live across India
            </span>
          </Reveal>

          <Reveal delay={100}>
            <h1 className="mt-6 text-5xl md:text-7xl font-display font-medium leading-[1.05] tracking-tight">
              India's Trusted Professionals
              <br />
              <span className="text-brand-400">Near You</span>
            </h1>
          </Reveal>

          <Reveal delay={200}>
            <p className="mt-6 text-zinc-300 max-w-xl mx-auto text-lg leading-relaxed">
              Electricians, plumbers, AC technicians and more — verified, rated and
              available across India, when you need them.
            </p>
          </Reveal>

          <Reveal delay={300}>
            <form
              onSubmit={submitSearch}
              className="mt-10 max-w-2xl mx-auto bg-white rounded-full sm:rounded-full p-2 flex flex-col sm:flex-row gap-2 shadow-2xl shadow-black/30"
            >
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="flex-1 px-5 py-3 rounded-full text-zinc-800 bg-zinc-50 focus:outline-none"
              >
                <option value="">Select a service…</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                value={citySearchText}
                onChange={(e) => setCitySearchText(e.target.value)}
                placeholder={city ? `${city.name} — or type any city` : "Your city — Mumbai, Delhi, Patna…"}
                list="lf-cities"
                className="flex-1 px-5 py-3 rounded-full text-zinc-800 bg-zinc-50 focus:outline-none"
              />
              <datalist id="lf-cities">
                {["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Pune", "Jaipur", "Surat", "Lucknow"].map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
              <button
                type="submit"
                className="px-7 py-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white font-medium active:scale-[0.97] transition-transform"
              >
                Search
              </button>
            </form>
          </Reveal>
        </div>
      </section>

      {/* AI service assistant */}
      <section className="max-w-3xl mx-auto px-4 -mt-7 relative z-10">
        <Reveal>
          <div className="bg-white rounded-2xl border border-zinc-200 shadow-lg shadow-zinc-900/5 p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-mono uppercase tracking-widest">
                AI
              </span>
              <h2 className="font-display text-lg">Not sure which service you need?</h2>
            </div>
            <form onSubmit={classifyProblem} className="flex flex-col sm:flex-row gap-2">
              <input
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                placeholder="Describe your problem, e.g. 'My AC is running but not cooling'"
                className="flex-1 px-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-brand-500"
              />
              <button
                type="submit"
                disabled={suggesting}
                className="px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-700 text-white text-sm font-medium disabled:opacity-60 active:scale-[0.97]"
              >
                {suggesting ? "Analyzing…" : "Get suggestion"}
              </button>
            </form>
            {suggestion && (
              <div className="mt-4 p-4 rounded-xl bg-brand-50 border border-brand-100 flex flex-wrap items-center gap-3">
                <span className="text-2xl">{CATEGORY_ICONS[suggestion.icon] || "🛠️"}</span>
                <div className="text-sm">
                  <span className="text-zinc-600">Sounds like </span>
                  <b className="text-brand-700">{suggestion.name}</b>
                  <span className="text-zinc-400 text-xs font-mono">
                    {" "}
                    · {Math.round(suggestion.confidence * 100)}% match
                  </span>
                </div>
                <Button
                  onClick={() => goSearch(city, suggestion.slug)}
                  size="sm"
                  className="ml-auto"
                >
                  Find providers →
                </Button>
              </div>
            )}
            {problem && !suggesting && suggestion === null && (
              <p className="mt-3 text-xs text-zinc-500">
                Couldn't identify a service — try keywords like "AC", "leak", "fan" or "paint".
              </p>
            )}
          </div>
        </Reveal>
      </section>

      {/* Categories */}
      <section id="categories" className="max-w-6xl mx-auto px-4 py-20 scroll-mt-20">
        <Reveal className="text-center">
          <span className="text-xs font-mono uppercase tracking-widest text-brand-600">
            What we do
          </span>
          <h2 className="mt-2 text-3xl md:text-5xl font-display font-medium tracking-tight">
            Popular Services
          </h2>
          <p className="text-zinc-500 mt-3">What do you need help with today?</p>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.length === 0
            ? [...Array(6)].map((_, i) => (
                <div key={i} className="h-44 rounded-2xl bg-zinc-200 animate-pulse" />
              ))
            : categories.map((c, i) => (
                <Reveal key={c._id} delay={i * 80}>
                  <a
                    href={`/search?category=${c.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      goSearch(city, c.slug);
                    }}
                    className="group relative overflow-hidden bg-zinc-900 rounded-2xl hover:shadow-xl hover:shadow-zinc-900/20 transition-all duration-300 h-52 block"
                  >
                    <img
                      src={c.image || `/images/categories/${c.slug}.jpg`}
                      alt={c.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/35 to-zinc-950/10" />
                    <div className="relative h-full flex flex-col justify-end p-4 text-white">
                      <div className="text-2xl">{CATEGORY_ICONS[c.icon] || "🛠️"}</div>
                      <div className="mt-1.5 font-display font-semibold">{c.name}</div>
                      <div className="text-xs text-zinc-300/90 mt-1 line-clamp-2">{c.description}</div>
                    </div>
                  </a>
                </Reveal>
              ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-white border-y border-zinc-100 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4 py-20">
          <Reveal className="text-center">
            <span className="text-xs font-mono uppercase tracking-widest text-brand-600">
              Simple process
            </span>
            <h2 className="mt-2 text-3xl md:text-5xl font-display font-medium tracking-tight">
              How It Works
            </h2>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS.map((s, i) => (
              <Reveal key={s.step} delay={i * 100}>
                <div className="p-7 rounded-2xl bg-paper border border-zinc-200 hover:border-brand-300 hover:-translate-y-1 transition-all duration-300">
                  <div className="text-brand-600 font-mono text-sm">{s.step}</div>
                  <h3 className="font-display text-lg font-semibold mt-3">{s.title}</h3>
                  <p className="text-sm text-zinc-500 mt-2 leading-relaxed">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Top-rated professionals */}
      <section id="top-pros" className="max-w-6xl mx-auto px-4 py-20 scroll-mt-20">
        <Reveal className="text-center">
          <span className="text-xs font-mono uppercase tracking-widest text-brand-600">
            Trusted by customers
          </span>
          <h2 className="mt-2 text-3xl md:text-5xl font-display font-medium tracking-tight">
            Top-Rated Professionals
          </h2>
          <p className="text-zinc-500 mt-3">Highest rated verified providers on GlobalFix</p>
        </Reveal>
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {topPros.length === 0
            ? [...Array(3)].map((_, i) => (
                <div key={i} className="h-64 rounded-2xl bg-zinc-200 animate-pulse" />
              ))
            : topPros.map((p, i) => (
                <Reveal key={p._id} delay={i * 100}>
                  <ProviderCard provider={p} />
                </Reveal>
              ))}
        </div>
      </section>

      {/* CTA for providers */}
      <section className="max-w-6xl mx-auto px-4 pb-24">
        <Reveal>
          <div className="rounded-3xl overflow-hidden bg-zinc-900 grid grid-cols-1 md:grid-cols-2 shadow-2xl shadow-zinc-900/20">
            <div className="relative min-h-60">
              <img
                src="/images/categories/handshake.jpg"
                alt="Trusted professionals"
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-zinc-900/50 to-transparent" />
            </div>
            <div className="p-8 md:p-12 flex flex-col justify-center">
              <span className="text-xs font-mono uppercase tracking-widest text-brand-400">
                For professionals
              </span>
              <h2 className="text-3xl md:text-4xl font-display font-medium text-white mt-3 leading-tight">
                Are you a service professional?
              </h2>
              <p className="text-zinc-400 mt-4 leading-relaxed">
                Join GlobalFix to reach new customers in your area, manage bookings
                and grow your business — free to get started.
              </p>
              <Button to="/register" variant="primary" size="lg" className="mt-7 self-start">
                Register as a Provider
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
