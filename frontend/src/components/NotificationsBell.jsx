import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const TYPE_ICONS = {
  booking_created: "📥",
  booking_accepted: "✅",
  booking_rejected: "❌",
  booking_status: "🔄",
  review: "⭐",
  general: "🔔",
};

export default function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  const load = useCallback(() => {
    api
      .get("/notifications")
      .then((res) => {
        setItems(res.data.notifications);
        setUnread(res.data.unreadCount);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // poll every 30s
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      try {
        await api.patch("/notifications/read-all");
        setUnread(0);
        setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggle}
        title="Notifications"
        className="relative w-9 h-9 rounded-lg hover:bg-slate-100 grid place-items-center text-lg"
      >
        🔔
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold grid place-items-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-xl z-50">
          <div className="px-4 py-3 border-b border-slate-100 font-semibold text-sm text-slate-900">
            Notifications
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">No notifications yet</p>
          ) : (
            items.map((n) => (
              <Link
                key={n._id}
                to="/my-bookings"
                onClick={() => setOpen(false)}
                className={`block px-4 py-3 border-b border-slate-50 hover:bg-slate-50 ${
                  n.isRead ? "" : "bg-brand-50/50"
                }`}
              >
                <div className="flex gap-2 text-sm">
                  <span>{TYPE_ICONS[n.type] || "🔔"}</span>
                  <div>
                    <div className="font-medium text-slate-800">{n.title}</div>
                    <div className="text-slate-500 mt-0.5">{n.message}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
