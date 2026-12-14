/* Global micro-UX primitives: toasts, scroll restoration, page titles. */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

/* ── Toasts ─────────────────────────────────────────────── */
const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((text, type = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] space-y-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 animate-in ${
              t.type === "err"
                ? "bg-red-600 text-white"
                : "bg-zinc-900 text-white"
            }`}
          >
            <span>{t.type === "err" ? "⚠️" : "✓"}</span>
            <span className="flex-1">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

/* ── Scroll to top on route change ──────────────────────── */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/* ── Document title per page ─────────────────────────────── */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | GlobalFix` : "GlobalFix – Find Trusted Professionals Near You";
    return () => {
      document.title = "GlobalFix – Find Trusted Professionals Near You";
    };
  }, [title]);
}
