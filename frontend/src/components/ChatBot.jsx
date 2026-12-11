import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Logo from "./Logo.jsx";
import api from "../services/api";
import { useAuth } from "../context/AuthContext.jsx";

const WELCOME = (name) => ({
  role: "bot",
  text: `Hi${name ? ` ${name.split(" ")[0]}` : ""}! 👋 I'm the GlobalFix assistant.\nI can help you book a service, track a professional, handle payments/OTPs — or just answer questions.`,
  suggestions: ["Find services", "My bookings", "How pricing works"],
});

/* Render \n lines + **bold** segments */
const Rich = ({ text }) => (
  <span>
    {text.split("\n").map((line, i) => {
      const parts = line.split(/\*\*(.+?)\*\*/g);
      return (
        <span key={i} className="block">
          {parts.map((p, j) => (j % 2 ? <b key={j}>{p}</b> : p))}
        </span>
      );
    })}
  </span>
);

export default function ChatBot() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem("lf_chat");
      return saved ? JSON.parse(saved) : [WELCOME(user?.name)];
    } catch {
      return [WELCOME(user?.name)];
    }
  });
  const bodyRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem("lf_chat", JSON.stringify(messages.slice(-30)));
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || typing) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: msg }]);
    setTyping(true);
    try {
      const { data } = await api.post("/services/chat", {
        message: msg,
        context: { lastIntent: null },
      });
      // small delay so it feels alive
      setTimeout(() => {
        setMessages((m) => [...m, { role: "bot", text: data.reply, suggestions: data.suggestions, action: data.action }]);
        setTyping(false);
      }, 450);
    } catch {
      setMessages((m) => [...m, { role: "bot", text: "I'm having a connection issue. Please try again in a moment." }]);
      setTyping(false);
    }
  };

  const goto = (to) => {
    setOpen(false);
    navigate(to);
  };

  const lastBot = [...messages].reverse().find((m) => m.role === "bot");

  return (
    <>
      {/* Floating launcher */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Assistant"
        className={`fixed sf-bottom right-5 z-[60] w-14 h-14 rounded-full shadow-lg grid place-items-center text-2xl transition-all active:scale-95 ${
          open ? "bg-zinc-900 text-white rotate-90" : "bg-brand-600 hover:bg-brand-500 text-white hover:shadow-xl"
        }`}
      >
        {open ? "✕" : "💬"}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-5 z-[60] w-[calc(100vw-2.5rem)] sm:w-96 max-h-[calc(100dvh-7rem)] flex flex-col rounded-2xl bg-white border border-zinc-200 shadow-2xl overflow-hidden animate-in">
          {/* Header */}
          <div className="bg-brand-600 text-white px-4 py-3.5 flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-white/15 grid place-items-center"><Logo size={26} variant="light" /></span>
            <div className="flex-1">
              <p className="font-semibold text-sm leading-tight">GlobalFix Assistant</p>
              <p className="text-[11px] text-brand-100 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-300 animate-pulse" />
                Online · replies instantly
              </p>
            </div>
          </div>

          {/* Messages */}
          <div ref={bodyRef} className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2.5 bg-paper max-h-96 sm:max-h-[420px]">
            {messages.slice(-30).map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-brand-600 text-white rounded-br-md"
                      : "bg-white border border-zinc-200 text-zinc-800 rounded-bl-md"
                  }`}
                >
                  {m.role === "bot" ? <Rich text={m.text} /> : m.text}
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start">
                <div className="bg-white border border-zinc-200 rounded-2xl rounded-bl-md px-4 py-3 flex gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce"
                      style={{ animationDelay: `${i * 120}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Action + suggestions from last bot message */}
            {!typing && lastBot?.action && (
              <button
                onClick={() => goto(lastBot.action.to)}
                className="w-full text-[13px] font-medium px-3.5 py-2.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-700 hover:bg-brand-100 transition-colors"
              >
                {lastBot.action.label} →
              </button>
            )}
            {!typing && lastBot?.suggestions && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {lastBot.suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-[12px] px-3 py-1.5 rounded-full border border-zinc-200 bg-white text-zinc-600 hover:border-brand-400 hover:text-brand-700 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="border-t border-zinc-200 p-2.5 flex gap-2 bg-white"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything… e.g. 'my AC is not cooling'"
              className="flex-1 px-3.5 py-2.5 rounded-full border border-zinc-300 text-sm focus:outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="w-10 h-10 rounded-full bg-brand-600 hover:bg-brand-500 text-white grid place-items-center disabled:opacity-40 shrink-0"
              aria-label="Send"
            >
              ➤
            </button>
          </form>
        </div>
      )}
    </>
  );
}
