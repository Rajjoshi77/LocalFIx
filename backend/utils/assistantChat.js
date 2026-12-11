// ── GlobalFix Assistant ─────────────────────────────────────────────────
// A rule-based conversational support bot with live account context.
// Same philosophy as classifyService: deterministic, free, swappable with an
// LLM later by keeping the response shape:
//   { reply, suggestions: string[], action: { label, to } | null }

import Booking from "../models/Booking.js";
import Category from "../models/Category.js";
import Payment from "../models/Payment.js";

const has = (text, words) => words.some((w) => text.includes(w));
// short greetings need word boundaries so "start otp" doesn't match "start"
const hasWord = (text, words) => words.some((w) => new RegExp(`\\b${w}\\b`).test(text));

// ── Intent detection ───────────────────────────────────────────────────
const detectIntent = (text, ctx) => {
  const t = ` ${text.toLowerCase().trim()} `;

  // Greeting only if the message starts with one (short pleasantries)
  if (
    /^(hi|hello|hey|namaste|good\s(morning|evening|afternoon))\b/.test(t.trim()) &&
    t.trim().split(/\s+/).length <= 4
  )
    return { intent: "greeting" };

  if (has(t, ["book", "booking", "schedule", "appointment", "slot", "hire"]) && !has(t, ["cancel", "my booking"]))
    return { intent: "how_book" };

  if (has(t, ["cancel", "cancellation"]))
    return { intent: "cancel_help" };

  if (has(t, ["track", "where is", "location", "gps", "arrive", "reached"]))
    return { intent: "track_help" };

  if (has(t, ["otp", "code", "start otp", "end otp"]))
    return { intent: "otp_help" };

  if (has(t, ["pay", "payment", "upi", "card", "razorpay", "bill", "invoice", "charge"]))
    return { intent: "payment_help" };

  if (has(t, ["refund", "money back", "recharge"]))
    return { intent: "refund" };

  if (has(t, ["price", "cost", "charge", "rate", "how much", "fees", "commission", "expensive"]))
    return { intent: "pricing" };

  if (has(t, ["my booking", "my order", "history", "past booking", "my job", "my request"]))
    return { intent: "my_bookings" };

  if (has(t, ["service", "services", "category", "categories", "what do you offer", "what can i get", "offer"]))
    return { intent: "services" };

  if (has(t, ["complaint", "bad service", "worst", "scam", "fraud", "cheat", "rude", "not working", "problem with"]))
    return { intent: "complaint" };

  if (has(t, ["provider", "become a partner", "partner", "work for", "join as", "earn", "job for me"]))
    return ctx.role === "provider" ? { intent: "provider_dash" } : { intent: "become_provider" };

  if (has(t, ["safe", "safety", "trust", "verified", "verify", "secure", "scam?"]))
    return { intent: "trust" };

  if (has(t, ["contact", "human", "support", "agent", "call", "email", "phone", "help me talk"]))
    return { intent: "human" };

  if (has(t, ["thank", "thanks", "great", "awesome", "nice"]))
    return { intent: "thanks" };

  if (has(t, ["who are you", "what are you", "what can you do", "help", "guide me", "options"]))
    return { intent: "capabilities" };

  if (ctx.lastIntent === "services" && has(t, ["book", "first", "one"]))
    return { intent: "how_book" };

  return { intent: "fallback" };
};

// ── Live data helpers ──────────────────────────────────────────────────
const myBookingsSummary = async (user) => {
  const bookings = await Booking.find({ customerId: user._id }).sort({ createdAt: -1 }).limit(3);
  if (bookings.length === 0) {
    return {
      reply: "You don't have any bookings yet. Want me to help you find a professional?",
      suggestions: ["Find services", "How pricing works"],
      action: { label: "🔍 Browse services", to: "/search" },
    };
  }
  const lines = bookings.map((b) => {
    const status =
      b.status === "in_progress" ? "🔧 in progress"
      : b.status === "accepted" ? "✅ accepted — awaiting Start OTP"
      : b.status === "pending" ? "⏳ pending provider approval"
      : b.status === "completed" ? "🏁 completed"
      : b.status === "reviewed" ? "⭐ completed & reviewed"
      : b.status === "cancelled" ? "❌ cancelled"
      : b.status === "rejected" ? "🚫 rejected" : b.status;
    return `• ${status} — ${new Date(b.serviceDate).toDateString()}, ${b.timeSlot}`;
  });
  const unpaid = bookings.filter((b) => ["completed", "reviewed"].includes(b.status) && b.paymentStatus === "unpaid");
  const unpaidNote = unpaid.length
    ? `\n\n💡 You have ${unpaid.length} unpaid job${unpaid.length > 1 ? "s" : ""} — settle from My Bookings.`
    : "";

  return {
    reply: `Here are your latest bookings:\n${lines.join("\n")}${unpaidNote}`,
    suggestions: ["How do I pay?", "Track my provider", "Cancel a booking"],
    action: { label: "📖 Open My Bookings", to: "/my-bookings" },
  };
};

const servicesList = async () => {
  const cats = await Category.find({ isActive: true }).select("name description");
  const lines = cats.map((c) => `• ${c.name}${c.description ? ` — ${c.description}` : ""}`);
  return {
    reply: `Here's everything on GlobalFix across India:\n${lines.join("\n")}\n\nTell me what's broken or what you need — for example "my AC is not cooling" — and I'll point you to the right professionals.`,
    suggestions: ["My AC is not cooling", "There's a water leak", "How do I book?"],
    action: { label: "🔍 Browse services", to: "/search" },
  };
};

// ── Intent → response ──────────────────────────────────────────────────
const answer = async (intent, ctx) => {
  const name = ctx.name ? `, ${ctx.name.split(" ")[0]}` : "";

  switch (intent) {
    case "greeting":
      return {
        reply: `Hi${name}! 👋 I'm the GlobalFix assistant. I can help you book a service, track a professional, handle payments or OTPs, or report a problem. What do you need?`,
        suggestions: ctx.role === "provider"
          ? ["My earnings", "How do OTPs work?", "Talk to support"]
          : ["Find services", "My bookings", "How pricing works"],
      };

    case "capabilities":
      return {
        reply:
          "I can help with:\n• 🔍 Finding & booking services\n• 📍 Tracking your professional live\n• 🔐 Start/End OTP questions\n• 💳 Payments, bills & the 15% fee\n• ❌ Cancellations\n• ⚠️ Complaints & refunds\n• 💼 Joining as a provider",
        suggestions: ["Find services", "My bookings", "How do OTPs work?"],
      };

    case "how_book":
      return {
        reply:
          "Booking takes 4 taps:\n1️⃣ Pick a category or describe your problem\n2️⃣ Choose a professional (rated, verified, nearest first)\n3️⃣ Pick a date + free time slot\n4️⃣ Confirm — the provider accepts and you'll get their Start OTP by email.\n\nOn the job day: they confirm GPS arrival → selfie check → you share the Start OTP → live timer runs → share the End OTP only when the work is done. 🛡️",
        suggestions: ["Find services", "What services are available?", "How pricing works"],
        action: { label: "🔍 Find services", to: "/search" },
      };

    case "cancel_help":
      return {
        reply:
          ctx.role === "customer"
            ? "You can cancel any booking that hasn't started from **My Bookings → Cancel booking**. Once a job is in progress or completed it can't be self-cancelled — but if something went wrong, I'll flag it to our team: just tell me what happened."
            : "Providers can reject a request while it's still pending. After accepting, a cancellation affects your quality score.",
        suggestions: ["My bookings", "Report a problem"],
        action: { label: "📖 My Bookings", to: "/my-bookings" },
      };

    case "track_help":
      return {
        reply:
          "Tracking works like this:\n• After the provider accepts, open the booking and tap **🗺️ Track live**\n• Once they share their location you'll see them moving on a live map with the distance to your address\n• Their GPS confirms arrival automatically (within 3 km of your address)",
        suggestions: ["My bookings", "How do OTPs work?"],
        action: { label: "📖 My Bookings", to: "/my-bookings" },
      };

    case "otp_help":
      return {
        reply:
          "OTPs keep every job safe:\n• **Start OTP** — emailed to you when the provider accepts. Share it ONLY after they arrive at your address and complete the identity selfie.\n• **End OTP** — emailed when work begins. Share it ONLY when the job is finished to your satisfaction.\n• Codes expire in 30 minutes — you can regenerate anytime from the booking card.\n\nNever share an OTP before the work is done. 🛡️",
        suggestions: ["My bookings", "Talk to support"],
        action: { label: "📖 My Bookings", to: "/my-bookings" },
      };

    case "payment_help":
      return {
        reply:
          ctx.role === "provider"
            ? "Your earnings: every job pays you the final bill minus a 15% platform fee. Check **Received** (settled) vs **Awaiting payment** (customer hasn't paid yet) on the Requests page."
            : "You can pay two ways after the job:\n• 💳 **Pay online** — UPI/card via Razorpay, gets you an instant email receipt\n• 💵 **Cash** — hand it to the professional and tap 'I paid cash'\nThe final bill is set after the work — it includes a 15% platform fee that keeps GlobalFix verified and safe.",
        suggestions: ctx.role === "provider" ? ["My earnings", "Talk to support"] : ["My bookings", "Refund policy"],
        action: ctx.role === "provider" ? { label: "📋 Requests", to: "/provider/bookings" } : { label: "📖 My Bookings", to: "/my-bookings" },
      };

    case "refund":
      return {
        reply:
          "Refund policy:\n• Paid online but job wasn't completed properly? → report it and our team reviews for a full refund or free re-service\n• Cash payments → resolved directly, we mediate disputes\n• Cancelled before start → online payments are refunded in 3–5 working days\n\nTell me what went wrong and I'll raise it to support.",
        suggestions: ["Report a problem", "Talk to support"],
      };

    case "pricing":
      return {
        reply:
          "Transparent pricing:\n• Every professional sets their own starting price (visible on their profile)\n• The final bill is agreed after the work — no hidden charges\n• GlobalFix adds a 15% platform fee, which covers verification, secure payments and support\n• You see the exact split before you confirm payment",
        suggestions: ["Find services", "How do I book?"],
      };

    case "my_bookings":
      return ctx.role === "provider"
        ? {
            reply: "Your incoming requests and their payment status live on the Requests page. The summary at the top shows Received vs Awaiting payment.",
            suggestions: ["My earnings", "How do OTPs work?"],
            action: { label: "📋 Open Requests", to: "/provider/bookings" },
          }
        : await myBookingsSummary(ctx.user);

    case "services":
      return await servicesList();

    case "complaint":
      return {
        reply:
          "I'm sorry that happened. 🙏 Here's what I'll do:\n1. This report is flagged to our support team with your account\n2. If you've rated the job already, admins see it automatically\n3. A resolution (re-service or refund) is typically decided within 48 hours\n\nYou can also report directly on the completed booking (Rate service → low rating) or write to support@globalfix.app.",
        suggestions: ["Talk to support", "My bookings"],
      };

    case "trust":
      return {
        reply:
          "Every professional on GlobalFix goes through:\n✅ Admin identity & business verification\n✅ GPS arrival confirmation at your address\n✅ Live identity selfie before starting\n✅ Job verified with Start/End OTP\n✅ Public ratings from real completed jobs\n\nYou also get an email receipt for every payment. Your safety is the product. 🛡️",
        suggestions: ["Find services", "How do I book?"],
      };

    case "become_provider":
      return {
        reply:
          "Great choice! 💼 As a GlobalFix partner you get:\n• Free listing to customers near you\n• Jobs matched by your category & area\n• Clear earnings (bill minus 15% platform fee)\n\nRegister with the 'I provide services' option, complete your business profile, and admin verifies you — usually within a day.",
        suggestions: ["What services are in demand?", "Talk to support"],
        action: { label: "🛠️ Become a provider", to: "/register" },
      };

    case "provider_dash":
      return {
        reply: "Everything for your business lives in your dashboard: requests, earnings, profile & availability.",
        suggestions: ["My earnings", "How do OTPs work?"],
        action: { label: "📋 Open Requests", to: "/provider/bookings" },
      };

    case "human":
      return {
        reply:
          "You can reach a human at:\n📧 support@globalfix.app\n🕘 Mon–Sat, 9:00–19:00 IST\n\nOr describe your issue here and I'll route it to the right team immediately.",
        suggestions: ["Report a problem", "My bookings"],
      };

    case "thanks":
      return { reply: "Happy to help! 😊 Anything else — bookings, payments, tracking — I'm right here.", suggestions: ["Find services", "My bookings"] };

    case "fallback":
    default:
      return {
        reply:
          "I didn't fully get that. Try asking me about:\n• Booking a service (\"I need an electrician\")\n• My bookings & payments\n• Tracking, OTPs, refunds or complaints",
        suggestions: ["Find services", "My bookings", "How do OTPs work?"],
      };
  }
};

/**
 * POST body: { message, history: [{role, content}], context: { lastIntent } }
 * Auth optional — personalized when req.user exists.
 */
export const assistantChat = async (req, res) => {
  const message = String(req.body?.message || "").slice(0, 500);
  if (!message.trim()) {
    return res.status(400).json({ success: false, message: "Message is required" });
  }

  const user = req.user || {};
  const ctx = {
    name: user.name || "",
    role: user.role || "guest",
    user,
    lastIntent: req.body?.context?.lastIntent || null,
  };

  const { intent } = detectIntent(message, ctx);
  const result = await answer(intent, ctx);

  // Problem description → attach the service classifier result (LLM swap point)
  if (intent === "fallback" || has(message.toLowerCase(), ["leak", "not cooling", "fan", "paint", "clean", "broken", "repair", "fix"])) {
    const { classifyService } = await import("./assistant.js");
    const cls = classifyService(message);
    if (cls && cls.confidence >= 0.5) {
      const cat = await Category.findOne({ slug: cls.categorySlug }).select("name");
      if (cat) {
        result.reply = `Sounds like a ${cat.name.toLowerCase()} issue 🔧\n\n${result.reply}`;
        result.action = { label: `🔍 Find ${cat.name} pros`, to: `/search?category=${cls.categorySlug}` };
        result.suggestions = ["How do I book?", "How pricing works", "My bookings"];
      }
    }
  }

  res.json({ success: true, intent, ...result });
};
