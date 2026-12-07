import { useEffect, useState, useRef } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";

/* In-job chat between customer and provider (polls every 8s while open).
   Works for both roles — "my" messages are the ones sent by the logged-in user. */
const BookingChat = ({ bookingId }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState(null);
  const [text, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const boxRef = useRef(null);

  const load = () =>
    api
      .get(`/chat/bookings/${bookingId}/messages`)
      .then(({ data }) => setMessages(data.messages))
      .catch(() => setMessages([]));

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [bookingId]);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await api.post(`/chat/bookings/${bookingId}/messages`, { text });
      setInput("");
      load();
    } finally {
      setSending(false);
    }
  };

  const isMine = (m) =>
    m.senderRole === (user?.role === "provider" ? "provider" : "customer") &&
    String(m.senderId?._id || m.senderId) === String(user?._id);

  return (
    <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 overflow-hidden">
      <div className="px-4 py-2.5 bg-white border-b border-zinc-200 text-[11px] font-mono uppercase tracking-widest text-zinc-500">
        Chat with the {user?.role === "provider" ? "customer" : "professional"}
      </div>
      <div ref={boxRef} className="h-44 overflow-y-auto px-4 py-3 space-y-2.5">
        {messages && messages.length === 0 && (
          <p className="text-xs text-zinc-400 text-center pt-8">
            No messages yet — say hi 👋
          </p>
        )}
        {messages?.map((m) => {
          const mine = isMine(m);
          return (
            <div key={m._id} className={mine ? "flex justify-end" : "flex justify-start"}>
              <div
                className={`max-w-[80%] px-3 py-2 rounded-2xl text-[13px] ${
                  mine
                    ? "bg-brand-600 text-white rounded-br-md"
                    : "bg-white border border-zinc-200 text-zinc-800 rounded-bl-md"
                }`}
              >
                <p className={`text-[10px] mb-0.5 ${mine ? "text-brand-200" : "text-zinc-400"}`}>
                  {m.senderId?.name || m.senderRole}
                </p>
                {m.text}
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={send} className="border-t border-zinc-200 bg-white p-2.5 flex gap-2">
        <input
          value={text}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message…"
          maxLength={1000}
          className="flex-1 px-3.5 py-2 rounded-full border border-zinc-300 text-sm focus:outline-none focus:border-brand-500"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="px-4 rounded-full bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default BookingChat;
