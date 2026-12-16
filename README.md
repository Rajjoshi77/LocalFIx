<div align="center">

<img src="frontend/public/logo.svg" width="72" alt="GlobalFix logo" />

# GlobalFix

**India's trusted home-service marketplace — find, book, pay and track verified professionals.**

[![Live App](https://img.shields.io/badge/🌐_Live-globalfix--best.vercel.app-2563eb?style=flat-square)](https://globalfix-best.vercel.app)
[![API](https://img.shields.io/badge/⚡_API-localfix--bnx2.onrender.com-000?style=flat-square)](https://localfix-bnx2.onrender.com/api/health)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![Node](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs)](https://expressjs.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb)](https://www.mongodb.com/atlas)
[![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?style=flat-square&logo=pwa)](https://web.dev/progressive-web-apps/)

</div>

---

GlobalFix is a full-stack **MERN service marketplace** where customers book verified electricians, plumbers, AC technicians, cleaners, carpenters and painters across 22+ Indian cities — with the trust infrastructure of a professional operations platform: ID verification, OTP-verified job start, live GPS tracking, photo evidence, and payments that settle the honest way — **after the job is done**.

| Home | Search | Live tracking |
|------|--------|----------|
| ![Home](docs/screenshots/home.png) | ![Search](docs/screenshots/search.png) | ![Stepper](docs/screenshots/bookings-stepper.png) |

## ✨ Features

### For customers
- **Pan-India geo search** — 22 preset cities + any Indian town via free geocoding; `$near` (2dsphere) radius search with distance, rating and price filters
- **Frictionless booking** — real-time slot availability, Today/Tomorrow quick-picks
- **Trust workflow** — watch your professional approach on a live map, share a 6-digit OTP to start the job, a second OTP to close it against an approved final bill
- **Pay after the job, your way**
  - 📲 **Direct UPI** — scan the platform QR with GPay / PhonePe / Paytm; the app verifies your UTR before marking paid
  - 💵 **Cash** — two-way confirmation: the customer marks it, the **professional must confirm** they received it
  - 🎁 **Wallet credits** — referral earnings auto-apply at checkout
- **Referrals & offers** — ₹100/₹100 referral program with one-tap WhatsApp sharing, coupon codes with server-side validation, live offer banners
- **Reviews that can't be faked** — only completed bookings can be rated, marked "Verified"

### For providers
- **Job verification workflow** — GPS arrival confirmation → identity selfie → customer start-OTP → before/after photos → final bill → end-OTP (dispute-proof job records)
- **Live location sharing** — auto-starts on acceptance, pause/resume
- **In-job chat** with customers (role-guarded, auto-refresh)
- **Earnings dashboard** — received, awaiting payment, pipeline, jobs done + rating

### For admins
- **Verification queue** — review provider ID documents (masked to last-4 digits), approve/reject with reason → trust badges flow through the whole app
- **Payments command center**
  - **UPI tab** — verify customer UTRs against the platform UPI account, one-tap confirm
  - **Payouts tab** — exactly how much is owed to each provider; mark transfers settled with a reference
  - **Refunds tab** — approve (gateway refund to source + wallet credits back) or reject with a reason
  - **Offers tab** — create coupon codes (flat/%, min-order, expiry, usage caps) and edit the live homepage banner
- **Platform analytics** — revenue, commission (15%), top categories, user management

### Platform
- **SEO engine** — 138 prerendered service×city landing pages (`/electrician-in-mumbai`…) + 10-article blog, per-page titles/canonicals/OG tags, **unique OG share card per city page**, JSON-LD (`Service`, `FAQPage`, `BreadcrumbList`, `BlogPosting`), sitemap with 151 URLs
- **PWA** — installable with brand icons, offline fallback page, safe service worker (API never cached)
- **Responsive perfection** — verified at 320–1600px; iOS safe-areas, no zoom-jump inputs, debounced filters
- **Smart resilience** — localStorage cache + static fallbacks so sleeping free-tier APIs never blank a page; GitHub Action pings the API every 10 min

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Client["React 19 + Vite + Tailwind 4"]
        UI["SPA + PWA<br/>Prerendered SEO pages"]
    end
    subgraph API["Express 5 + Node"]
        AUTH["JWT auth<br/>(cookie + bearer)"]
        BOOK["Bookings + OTP workflow"]
        PAY["Payments<br/>(UPI direct / cash / coupons)"]
        GEO["Geo search"]
    end
    subgraph Data["Atlas + Services"]
        DB[("MongoDB Atlas")]
        MAIL["SMTP / Resend"]
        RZP["Razorpay<br/>(dormant — ready to enable)"]
    end
    UI -->|axios| AUTH & BOOK & PAY & GEO
    BOOK --> DB
    GEO --> DB
    AUTH --> MAIL
    PAY --> DB
    RZP -.->|HMAC webhook<br/>when enabled| PAY
```

**Key patterns:** httpOnly cookie + bearer dual auth · raw-body capture for gateway webhook HMAC · atomic wallet debits with balance guard · pre-save password hashing · fail-fast env validation at boot · stale-while-revalidate caching on the client · rate-limited auth and money endpoints.

## 💳 How payments work

```
Customer books → job completed (end-OTP) → payment unlocks
  ├─ 📲 UPI direct: platform QR → customer pays any UPI app → submits UTR
  │      → admin verifies against received payments → paid ✓ receipt emailed
  ├─ 💵 Cash: customer marks → professional CONFIRMS received (or disputes)
  └─ 🎁 Wallet: credits auto-apply, balance guarded

Commission (15%) tracked per payment → Payouts tab shows exactly what
the platform owes each provider → settle with one tap + reference.
```

**Razorpay-ready:** the full gateway flow (orders, signature verification, server-to-server double-check, HMAC webhooks, Route auto-splits) is built and dormant — flipping `RAZORPAY_*` env vars re-enables it. See `docs/PAYMENTS_LIVE.md`.

## 🚀 Quick start

```bash
# 1 — Install
git clone https://github.com/Rajjoshi77/LocalFIx.git
cd LocalFIx
cd backend  && npm install
cd ../frontend && npm install

# 2 — Configure (backend/.env)
MONGO_URI=mongodb://127.0.0.1:27017/globalfix   # or Atlas
JWT_SECRET=any_long_random_string
CLIENT_URL=http://localhost:5173
PLATFORM_UPI_ID=yourname@upi        # enables the direct-UPI payment option
# optional: SMTP_PORT, RESEND_API_KEY, PLATFORM_COMMISSION_PERCENT=15

# 3 — Seed & run
cd backend && npm run seed && node server.js      # API → :5000
cd frontend && npm run dev                        # App → :5173
```

### Scripts

| Where | Command | What it does |
|-------|---------|--------------|
| backend | `npm run seed` / `seed:demo` | 6 categories / + demo providers & reviews (dev only!) |
| backend | `npm run reset` | Wipe & re-seed dev DB |
| frontend | `npm run build` | OG cards (138) → Vite build → prerender 138 SEO pages + 11 blog pages + sitemap |
| frontend | `npm run seo:ping` | Submit all URLs to Bing/Yandex via IndexNow |
| frontend | `node scripts/make-offer.mjs` | Regenerate WhatsApp/Instagram offer cards → `marketing/` |

## 🔐 The trust workflow

```
Customer books → Provider accepts → Live GPS sharing auto-starts
→ Provider confirms GPS arrival at customer's address
→ Identity selfie (uniform) → Customer shares START OTP → job starts
→ Before/after photos → Final bill → Customer approves with END OTP
→ Payment (UPI / cash / wallet) → 15% commission → Verified review
```

## 📦 Environment variables (backend)

| Variable | Required | Notes |
|----------|----------|-------|
| `MONGO_URI` | ✅ | Atlas or local (app exits at boot without it) |
| `JWT_SECRET` | ✅ | App exits at boot without it |
| `CLIENT_URL` | ✅ | CORS + cookie origin |
| `PLATFORM_UPI_ID` / `PLATFORM_UPI_NAME` | — | Enables the direct-UPI payment option |
| `PLATFORM_COMMISSION_PERCENT` | — | Default 15 |
| `REFERRAL_CREDIT` | — | Default 100 (₹ both sides) |
| `EMAIL_PROVIDER` | — | `smtp` (Gmail, port 465) or `resend` |
| `RAZORPAY_KEY_ID` / `SECRET` | — | Dormant — re-enables gateway checkout |
| `RAZORPAY_WEBHOOK_SECRET` | — | Verifies HMAC-signed webhooks |
| `RAZORPAY_ROUTE_ENABLED` | — | `1` = auto-split payouts (needs registered business) |

## 🗺 Roadmap

- [x] Trust workflow (OTP + GPS + selfie + photos)
- [x] Payments (UPI direct + cash two-way) + commission + wallet + referrals
- [x] 138 SEO landing pages + blog + PWA + offer system
- [ ] Public provider signup funnel
- [ ] Hindi / regional UI
- [ ] UC-style subscription tier

## 📄 License

MIT — built as a portfolio-grade production reference.
