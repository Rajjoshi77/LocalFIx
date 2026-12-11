import { Link } from "react-router-dom";

const CENTER = ""; // links omit location — search page picks the user's city

const SERVICES = [
  { name: "Electrician", slug: "electrician" },
  { name: "Plumber", slug: "plumber" },
  { name: "AC Repair", slug: "ac-repair" },
  { name: "Home Cleaning", slug: "home-cleaning" },
  { name: "Carpenter", slug: "carpenter" },
  { name: "Painting", slug: "painting" },
];

export default function Footer() {
  return (
    <footer className="bg-zinc-900 text-zinc-400 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <Link to="/" className="flex items-center gap-2 mb-3 w-fit">
            <span className="w-7 h-7 rounded-lg bg-brand-600 text-white grid place-items-center font-bold text-xs">
              LF
            </span>
            <span className="font-bold text-white">GlobalFix</span>
          </Link>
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
                href="tel:+919876543210"
                className="hover:text-brand-300 transition-colors"
              >
                +91 98765 43210
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-zinc-800 py-4 text-center text-xs">
        © {new Date().getFullYear()} GlobalFix. All rights reserved.
      </div>
    </footer>
  );
}
