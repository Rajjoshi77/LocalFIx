import { useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import NotificationsBell from "./NotificationsBell.jsx";

/* ── Icon set (inline SVG, 20px stroke) ─────────────────────── */
const Icon = ({ name, className = "w-5 h-5" }) => {
  const paths = {
    home: <path d="M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </>
    ),
    wrench: <path d="M14.7 6.3a4.5 4.5 0 0 0 5.9 5.9L15 17.8a2 2 0 1 1-2.8-2.8l5.6-5.6a4.5 4.5 0 0 0-5.9-5.9L9.5 6a2 2 0 1 0 2.8 2.8l2.4-2.5z" />,
    shield: (
      <>
        <path d="M12 3 5 6v5c0 4.4 3 8.4 7 10 4-1.6 7-5.6 7-10V6l-7-3z" />
        <path d="m9.5 12 2 2 3.5-4" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8h.01M12 11v5" />
      </>
    ),
    star: <path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2-5.6 3.2L7.7 13.8 3 9.5l6.3-.7L12 3z" />,
    logout: (
      <>
        <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
        <path d="M10 17l-5-5 5-5M5 12h11" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths[name]}
    </svg>
  );
};

/* ── Role-aware primary navigation ──────────────────────────── */
const linksFor = (role) => {
  const links = [
    { to: "/", label: "Home", icon: "home", end: true },
    { to: "/search", label: "Services", icon: "search" },
  ];
  if (role === "customer") {
    links.push({ to: "/my-bookings", label: "Bookings", icon: "calendar" });
  }
  if (role === "provider") {
    links.push(
      { to: "/provider/bookings", label: "Requests", icon: "calendar" },
      { to: "/provider/profile", label: "My Services", icon: "wrench" }
    );
  }
  if (role === "admin") {
    links.push({ to: "/admin", label: "Admin", icon: "shield" });
  }
  return links;
};

const SECTIONS = [
  { id: "categories", label: "Categories", icon: "grid" },
  { id: "how-it-works", label: "How it works", icon: "info" },
  { id: "top-pros", label: "Top Pros", icon: "star" },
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
    setMobileOpen(false);
    if (location.pathname === "/") {
      scrollToSection(id);
    } else {
      navigate("/");
      setTimeout(() => scrollToSection(id), 200);
    }
  };

  const initials =
    user?.name
      ?.split(" ")
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  const railItemCls = ({ isActive }) =>
    `flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-medium transition-all ${
      isActive
        ? "bg-brand-600 text-white shadow-sm shadow-brand-600/30"
        : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
    }`;

  return (
    <>
      {/* ── Desktop: fixed left rail (like AppStore-style sidebar) ── */}
      <aside className="hidden lg:flex fixed left-3 top-3 bottom-3 w-[92px] z-50 flex-col rounded-2xl bg-white border border-zinc-200 shadow-sm py-4 px-2">
        {/* Logo mark */}
        <Link
          to="/"
          className="w-11 h-11 mx-auto rounded-xl bg-brand-600 text-white grid place-items-center font-bold text-sm shadow-sm"
          title="GlobalFix home"
        >
          LF
        </Link>

        {/* Primary nav */}
        <nav className="mt-6 flex flex-col gap-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={railItemCls} title={l.label}>
              <Icon name={l.icon} />
              <span className="leading-none">{l.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Explore (landing sections) */}
        <div className="mt-6 pt-4 border-t border-zinc-100">
          <p className="text-center text-[10px] font-mono uppercase tracking-widest text-zinc-400 mb-2">
            Explore
          </p>
          <div className="flex flex-col gap-1">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => handleSection(s.id)}
                title={s.label}
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all"
              >
                <Icon name={s.icon} />
                <span className="leading-none">{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Bottom: account */}
        <div className="mt-auto pt-4 border-t border-zinc-100">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                title="My Profile"
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all"
              >
                <span className="w-5 h-5 rounded-full overflow-hidden bg-brand-100 grid place-items-center text-[9px] font-bold text-brand-700">
                  {providerProfile?.photo ? (
                    <img src={providerProfile.photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </span>
                <span className="leading-none">Profile</span>
              </Link>
              <button
                onClick={handleLogout}
                title="Logout"
                className="w-full flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-medium text-zinc-500 hover:text-red-600 hover:bg-red-50 transition-all"
              >
                <Icon name="logout" />
                <span className="leading-none">Logout</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              title="Sign in"
              className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-[11px] font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all"
            >
              <Icon name="user" />
              <span className="leading-none">Sign in</span>
            </Link>
          )}
        </div>
      </aside>

      {/* ── Top bar (all screens) ── */}
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur border-b border-zinc-200/80 lg:pl-[104px]">
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand wordmark — moves to top bar like the reference */}
          <Link to="/" className="flex items-center gap-2 shrink-0 lg:pl-2">
            <span className="lg:hidden w-8 h-8 rounded-lg bg-brand-600 text-white grid place-items-center font-bold text-sm">
              LF
            </span>
            <span className="font-bold text-lg tracking-tight text-zinc-900">
              Local<span className="text-brand-600">Fix</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <NotificationsBell />
                <Link
                  to="/dashboard"
                  className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-zinc-200 bg-white hover:border-brand-300 hover:shadow-sm transition-all"
                  title="Dashboard"
                >
                  <span className="w-7 h-7 rounded-full overflow-hidden bg-brand-100 grid place-items-center text-[11px] font-bold text-brand-700 shrink-0">
                    {providerProfile?.photo ? (
                      <img src={providerProfile.photo} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      initials
                    )}
                  </span>
                  <span className="text-sm font-medium text-zinc-700 max-w-32 truncate">{user.name}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="hidden lg:block text-sm px-4 py-2 rounded-full bg-zinc-900 text-white font-medium hover:bg-zinc-700 active:scale-[0.97] transition-all"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:block text-sm px-4 py-2 rounded-full hover:bg-zinc-100 text-zinc-700 font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="text-sm px-4 sm:px-5 py-2 rounded-full bg-zinc-900 text-white font-medium hover:bg-zinc-700 active:scale-[0.97] transition-all"
                >
                  Sign up
                </Link>
              </>
            )}

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden w-10 h-10 rounded-full hover:bg-zinc-100 grid place-items-center text-zinc-700"
              aria-label="Menu"
            >
              {mobileOpen ? <Icon name="close" /> : <Icon name="menu" />}
            </button>
          </div>
        </div>

        {/* ── Mobile / tablet menu ── */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-zinc-200 bg-white px-3 py-3 space-y-1 shadow-lg">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
                    isActive ? "text-brand-700 bg-brand-50" : "text-zinc-600 hover:bg-zinc-100"
                  }`
                }
              >
                <Icon name={l.icon} className="w-[18px] h-[18px]" />
                {l.label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-zinc-100">
              <p className="px-4 pb-1 text-[10px] font-mono uppercase tracking-widest text-zinc-400">Explore</p>
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleSection(s.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-zinc-600 hover:bg-zinc-100"
                >
                  <Icon name={s.icon} className="w-[18px] h-[18px]" />
                  {s.label}
                </button>
              ))}
            </div>
            <div className="border-t border-zinc-100 pt-2 mt-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-zinc-700 hover:bg-zinc-100"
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
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <Icon name="logout" className="w-[18px] h-[18px]" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-3 rounded-xl text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="block mx-2 my-1 px-4 py-3 rounded-full text-sm font-medium bg-zinc-900 text-white text-center"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
