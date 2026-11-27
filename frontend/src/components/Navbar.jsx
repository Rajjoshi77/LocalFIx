import { useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import NotificationsBell from "./NotificationsBell.jsx";

// Role-aware primary navigation
const linksFor = (role) => {
  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/search", label: "Find Services" },
  ];
  if (role === "customer") {
    links.push({ to: "/my-bookings", label: "My Bookings" });
  }
  if (role === "provider") {
    links.push(
      { to: "/provider/bookings", label: "Requests" },
      { to: "/provider/profile", label: "My Services" }
    );
  }
  if (role === "admin") {
    links.push({ to: "/admin", label: "Admin Panel" });
  }
  return links;
};

const SECTIONS = [
  { id: "categories", label: "Services" },
  { id: "how-it-works", label: "How it works" },
  { id: "top-pros", label: "Top Pros" },
];

export default function Navbar() {
  const { user, providerProfile, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = linksFor(user?.role);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/");
  };

  const scrollToSection = (id) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSection = (id) => {
    if (location.pathname === "/") {
      scrollToSection(id);
    } else {
      navigate("/");
      setTimeout(() => scrollToSection(id), 150);
    }
  };

  const navLinkCls = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive ? "text-brand-700 bg-brand-50" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  const mobileLinkCls = ({ isActive }) =>
    `block px-4 py-3 rounded-lg text-sm font-medium ${
      isActive ? "text-brand-700 bg-brand-50" : "text-slate-600 hover:bg-slate-100"
    }`;

  const initials =
    user?.name
      ?.split(" ")
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 shrink-0" onClick={() => setMobileOpen(false)}>
          <span className="w-8 h-8 rounded-lg bg-brand-600 text-white grid place-items-center font-bold text-sm">
            LF
          </span>
          <span className="font-bold text-lg text-slate-900">
            Local<span className="text-brand-600">Fix</span>
          </span>
        </Link>

        {/* Desktop primary nav */}
        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navLinkCls}>
              {l.label}
            </NavLink>
          ))}
          {/* Landing page section anchors (home only, keeps desktop nav uncluttered) */}
          {location.pathname === "/" &&
            SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => handleSection(s.id)}
                className="px-3 py-2 rounded-lg text-sm text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                {s.label}
              </button>
            ))}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <NotificationsBell />
              <Link
                to="/dashboard"
                className="hidden sm:flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-brand-600 px-2 py-1.5 rounded-lg hover:bg-slate-100"
                title="My profile"
              >
                <span className="w-8 h-8 rounded-full overflow-hidden bg-brand-100 grid place-items-center text-xs font-bold text-brand-700 shrink-0">
                  {providerProfile?.photo ? (
                    <img
                      src={providerProfile.photo}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <span className="hidden lg:inline max-w-28 truncate">{user.name}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="hidden md:block text-sm px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden sm:block text-sm px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-700"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="hidden sm:block text-sm px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium"
              >
                Sign up
              </Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden w-10 h-10 rounded-lg hover:bg-slate-100 grid place-items-center text-slate-700"
            aria-label="Menu"
          >
            {mobileOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-3 py-3 space-y-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setMobileOpen(false)}
              className={mobileLinkCls}
            >
              {l.label}
            </NavLink>
          ))}
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => handleSection(s.id)}
              className="w-full text-left px-4 py-3 rounded-lg text-sm text-slate-600 hover:bg-slate-100"
            >
              {s.label}
            </button>
          ))}

          <div className="border-t border-slate-100 pt-2 mt-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <span className="w-8 h-8 rounded-full overflow-hidden bg-brand-100 grid place-items-center text-xs font-bold text-brand-700">
                    {providerProfile?.photo ? (
                      <img src={providerProfile.photo} alt="" className="w-full h-full object-cover" />
                    ) : (
                      initials
                    )}
                  </span>
                  {user.name}
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block px-4 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="block mx-2 my-1 px-4 py-3 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white text-center"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
