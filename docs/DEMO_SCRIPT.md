# 🎬 GlobalFix — 90-Second Demo Video Script

Record with [OBS Studio](https://obsproject.com) (free) at **1920×1080**, browser zoom 110%,
devtools mobile view for one scene. Music: soft lo-fi, 20% volume. Total runtime: **~90s**.

---

## Scene 1 — Hook (0:00–0:08)
**Screen:** Homepage, full desktop, fresh load (logo animates in nav is static — hero card is the star).

**Narration:**
> "Finding a plumber in India is still a phone-call lottery. GlobalFix fixes that."


**Action:** Slow scroll from hero to the search card. Pause 1s.

---

## Scene 2 — Search & compare (0:08–0:22)
**Screen:** Search page, Delhi.

**Narration:**
> "Pick a service, pick your city — any city in India — and compare verified professionals with
> upfront prices, real ratings from completed jobs, and distance. No phone calls."

**Action:** Select "Electrician" from the sidebar (emoji list), hover one provider card so the lift shows.

---

## Scene 3 — Trust, not promises (0:22–0:40)
**Screen:** Provider details page, scroll slowly.

**Narration:**
> "Every professional is government-ID verified before they can accept a single job.
> Reviews can only come from real, completed bookings. What you see is what you get."

**Action:** Highlight the 🆔 ID Verified badge with cursor. Then click "Book now".

---

## Scene 4 — Booking in 30 seconds (0:40–0:55)
**Screen:** Booking form.

**Narration:**
> "Book a slot — today or tomorrow. Real availability, upfront estimate,
> and payment only after the job is done."

**Action:** Click "Tomorrow", pick a slot, type 3 words in the address, click "Request booking →".
Land on the green success screen with the summary card. **Pause here 1.5s — this shot sells.**

---

## Scene 5 — The trust workflow ⭐ (0:55–1:15)
**Screen:** Provider side — this is the differentiator. Record from a second browser/profile as the provider.

**Narration:**
> "Here's what makes GlobalFix different. The professional confirms arrival by GPS,
> takes a verification selfie, and the job only starts when the customer shares a one-time code.
> Before and after photos. An approved final bill. A record of every step."

**Action:** Screen-split or quick cuts: JobWorkflow steps → start OTP entry → "Start job".
(If recording both sides is too much, screen-record the customer's My Bookings page showing the
stepper **Requested → Confirmed → In progress → Done** and the OTP panel.)

---

## Scene 6 — Payments & growth loop (1:15–1:28)
**Screen:** Wallet/referral card in Profile, then the PWA on a phone (quick devtools mobile view).

**Narration:**
> "Pay by UPI, card, cash or wallet credits — commission handled automatically.
> Refer a friend over WhatsApp, earn ₹100 each. And it installs like an app."

**Action:** Click the green "Share on WhatsApp" button (the prefilled chat opens — that's the money shot).

---

## Scene 7 — Close (1:28–1:30)
**Screen:** Home hero, hold on the headline.

**Narration:**
> "GlobalFix. Verified professionals, near you."

**Action:** End card with the live URL: `localfix-b6vh.vercel.app`

---

## 🎙 Recording checklist
- [ ] Clear browser profile (no test accounts visible in header; use the QA customer for scenes 3–4)
- [ ] Two browser profiles ready: customer + provider (arjun@demo.localfix / password123)
- [ ] Backend running (`node server.js`) so nothing spins
- [ ] Record at 30fps, export MP4 (H.264), ~10MB for uploads
- [ ] Upload: YouTube (unlisted) + embed in README's top section once done
