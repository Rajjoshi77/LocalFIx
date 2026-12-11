# GlobalFix — Smart Local Service Finder

Find trusted local professionals (electricians, plumbers, AC technicians,
carpenters, cleaners, painters) in your city — book verified experts, track
them live, and pay safely in-app.

**Live demo:** _add your Vercel URL here after deploying_

---

## What it does

### For customers
- **Geo-powered search** — providers ranked by a smart score (rating 40%,
  distance 30%, experience 20%, engagement 10%), filterable by category,
  radius, rating, price and sort
- **Slot-based booking** with live availability and conflict protection (409)
- **Urban-Company-style job verification**:
  - Provider confirms **GPS arrival** at your geocoded address (3 km check)
  - **Live identity selfie** required before starting
  - **Start OTP** (emailed to you) must be shared to begin the job timer
  - **Before/after photos** of the work; **End OTP** to close the job
  - Jobs closed suspiciously fast are **auto-flagged for admin audit**
- **Live GPS tracking** — watch your professional move on a real map (Leaflet)
- **Payments** — Razorpay (UPI/cards) with a 15% platform commission, or cash
- **Reviews** — completed-only, one per booking, low ratings/complaints alert admins

### For providers
- Business profile with categories, pricing, availability & photo
- Earnings dashboard (gross / commission / net, online vs cash)
- Order history with full verification workflow (arrival → selfie → OTP → photos → bill)
- Real-time notifications

### For admins
- Provider verification, user management (block/search/paginated)
- Booking oversight with force-cancel
- Category management, analytics, **audit flags** (fast jobs, low ratings)

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind 4, Leaflet, Razorpay Checkout |
| Backend | Node.js, Express 5, Mongoose, JWT (httpOnly cookies), Multer, Cloudinary |
| Data | MongoDB (local dev → Atlas in prod) |
| Email | Nodemailer SMTP / Resend (welcome, OTPs, receipts) |
| Payments | Razorpay orders + HMAC signature verification, 15% commission engine |
| Security | Helmet, rate limiting (global + auth), NoSQL-injection sanitizer, role-based access |

## Project structure

```
backend/           Express API (routes / controllers / models / middleware / utils)
frontend/          React SPA (pages / components / context / services)
backend/logs/      dev email inbox (console mail provider)
render.yaml        Render deployment config
vercel.json        Vercel SPA config
DEPLOY.md          step-by-step production deployment guide
```

## Run it locally

```bash
# 1. Backend (terminal 1) — needs MongoDB running locally
cd backend
npm install
cp ../.env.example .env      # then set MONGO_URI etc.
npm run seed                 # categories
npm run seed:demo            # demo providers + reviews (dev only)
npm run dev                  # http://localhost:5000

# 2. Frontend (terminal 2)
cd frontend
npm install
npm run dev                  # http://localhost:5173
```

Emails: default `EMAIL_PROVIDER=console` prints OTPs to the terminal and
`backend/logs/emails.jsonl`. Set `smtp`/`resend` for real delivery.

## Deployment

See **[DEPLOY.md](DEPLOY.md)** — free-tier Render + Vercel + Atlas + Cloudinary,
including the go-live checklist.

## Demo accounts (after `npm run seed:demo`)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@localfix.com` | `admin12345` |
| Customer | `customer@test.com` | `password123` |
| Provider | `ramesh@demo.localfix` | `password123` |

---

Built as a production-grade MVP by [Rajjoshi77](https://github.com/Rajjoshi77).
