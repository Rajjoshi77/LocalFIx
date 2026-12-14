import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";
import { SEO_CATEGORIES, SEO_CITIES } from "../data/seoData.js";

const CENTER = ""; // links omit location — search page picks the user's city

const SERVICES = [
  { name: "Electrician", slug: "electrician" },
  { name: "Plumber", slug: "plumber" },
  { name: "AC Repair", slug: "ac-repair" },
  { name: "Home Cleaning", slug: "home-cleaning" },
  { name: "Carpenter", slug: "carpenter" },
  { name: "Painting", slug: "painting" },
];

// Internal-link cloud for SEO — top metros × services
const TOP_SEO = [
  "electrician-in-mumbai", "plumber-in-delhi", "ac-repair-in-bengaluru", "home-cleaning-in-hyderabad",
  "carpenter-in-pune", "painting-in-chennai", "electrician-in-delhi", "plumber-in-mumbai",
  "ac-repair-in-kolkata", "home-cleaning-in-pune", "carpenter-in-jaipur", "painting-in-delhi",
];

export default function Footer() {
  return (
    <footer className="bg-zinc-900 text-zinc-400 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <Link to="/" className="flex items-center gap-2.5 mb-1 w-fit">
            <Logo size={34} variant="light" />
            <span className="font-bold text-white text-lg tracking-tight">
              Global<span className="text-brand-400">fix</span>
            </span>
          </Link>
          <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-zinc-500 mb-3">
            Fix · Support · Grow
          </p>
          <p className="leading-relaxed">
            Smart Local Service Finder. Connect with trusted electricians, plumbers,
            AC technicians, cleaners, carpenters and painters near you.
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-white mb-3">Services</h4>
          <ul className="space-y-2">
            {SERVICES.map((s) => (
              <li key={s.slug}>
                <Link
                  to={`/search?category=${s.slug}${CENTER ? "&" + CENTER : ""}`}
                  className="hover:text-brand-300 transition-colors"
                >
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white mb-3">Quick Links</h4>
          <ul className="space-y-2">
            <li>
              <Link to="/search" className="hover:text-brand-300 transition-colors">
                Find Services
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-brand-300 transition-colors">
                Become a Provider
              </Link>
            </li>
            <li>
              <Link to="/blog" className="hover:text-brand-300 transition-colors">
                Blog
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-brand-300 transition-colors">
                Login
              </Link>
            </li>
          </ul>
          <h4 className="font-semibold text-white mt-6 mb-3">Contact</h4>
          <ul className="space-y-2">
            <li>Serving 20+ cities across India 🇮🇳</li>
            <li>
              <a
                href="mailto:support@globalfix.example"
                className="hover:text-brand-300 transition-colors"
              >
                support@globalfix.example
              </a>
            </li>
            <li>
              <a
                href="tel:+919426823235"
                className="hover:text-brand-300 transition-colors"
              >
                +91 94268 23235
              </a>
            </li>
          </ul>
        </div>
      </div>
      {/* Popular searches — internal links to SEO landing pages */}
      <div className="border-t border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">
            Popular searches
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {TOP_SEO.map((p) => (
              <Link key={p} to={`/${p}`} className="text-zinc-500 hover:text-brand-300 transition-colors">
                {p.split("-in-")[0].replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase())}
                {p.includes("-in-") && ` in ${p.split("-in-")[1].replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase())}`}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-zinc-800 py-4 text-center text-xs">
        © {new Date().getFullYear()} GlobalFix. All rights reserved.
      </div>
    </footer>
  );
}
