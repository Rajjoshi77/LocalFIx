import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import NotificationsBell from "./NotificationsBell.jsx";

export default function Navbar() {
  const { user, providerProfile, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-brand-600 text-white grid place-items-center font-bold text-sm">
            LF
          </span>
          <span className="font-bold text-lg text-slate-900">
            Local<span className="text-brand-600">Fix</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600">
          <a href="#categories" className="hover:text-brand-600">Services</a>
          <a href="#how-it-works" className="hover:text-brand-600">How it works</a>
          <a href="#top-pros" className="hover:text-brand-600">Top Pros</a>
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <NotificationsBell />
              <Link
                to="/dashboard"
                className="flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-brand-600"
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
                    user.name
                      ?.split(" ")
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase() || "U"
                  )}
                </span>
                <span className="hidden sm:inline">{user.name}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="text-sm px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-700"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="text-sm px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
