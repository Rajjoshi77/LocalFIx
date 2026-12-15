/* Share helpers — native share sheet on mobile, WhatsApp web-link fallback. */

/** Opens WhatsApp with a prefilled message (works on mobile + desktop web). */
export const shareOnWhatsApp = (text) => {
  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank", "noopener");
};

/** Native share sheet when available, WhatsApp otherwise. Returns what happened. */
export const shareOrWhatsApp = async ({ title, text }) => {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      if (err?.name === "AbortError") return "cancelled";
      // fall through to WhatsApp on share-sheet errors
    }
  }
  shareOnWhatsApp(text);
  return "whatsapp";
};

/** Standard referral invite message. */
export const referralMessage = (code, origin = window.location.origin) =>
  `🔧 Finding an electrician, plumber or AC technician just got easy! I use GlobalFix — verified pros, upfront prices, live tracking. Sign up with my code ${code} and we BOTH get ₹100 wallet credit:\n${origin}/register?ref=${code}`;

/** Generic app recommendation. */
export const appRecommendMessage = (origin = window.location.origin) =>
  `🔧 Just used GlobalFix to book a verified home professional — upfront prices, OTP-verified visits, live tracking. Worth a look:\n${origin}`;
