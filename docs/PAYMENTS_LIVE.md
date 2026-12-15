# 💳 GlobalFix — Real UPI Payments: Go-Live & Verification Guide

This is the exact path from "payments work in demo" to "real money moves between real accounts,
safely". Razorpay is India's standard gateway — UPI, cards, netbanking, wallets.

---

## Part 0 — How the flow works today (what's already safe)

Your codebase already enforces bank-grade rules. Nothing here needs to change:

| Protection | Where |
|---|---|
| Amounts computed **only on the server** from the booking record — client can never set a price | `createOrder` |
| Payment opens **only after job is completed** (end-OTP) | `loadBookingForCustomer` |
| Only the booking's own customer can create/verify its payment | ownership checks |
| HMAC-SHA256 signature check on every checkout callback | `verifyPayment` Gate 1 |
| Server-to-server confirmation with Razorpay's API (amount + order + captured) before marking paid | `verifyPayment` Gate 2 |
| Webhook (server-to-server) with HMAC verification on raw body — safety net if browser dies mid-payment | `webhookController` |
| Atomic "paid" transition — no double-charging/double-finalizing even with concurrent calls | `findOneAndUpdate({status: {$ne:'paid'}})` |
| Webhook retries are idempotent | same atomic guard |
| Wallet credits debited only after gateway confirms, with balance guard | `debitWalletGuarded` |
| Rate limits: global 300/15min + strict 30/10min on money endpoints | `server.js`, `paymentRoutes.js` |
| Mock payments auto-disabled the moment real keys exist | `mockPay` guard |

---

## Part 1 — Create the Razorpay account (10 min, do today)

1. Go to **[razorpay.com](https://razorpay.com)** → Sign Up.
2. Choose account type: **Individual / Sole Proprietor** is fine to start (you don't need a
   registered company). You'll need: **PAN card**, **bank account** (your provider-side account),
   and a website URL (`https://localfix-b6vh.vercel.app`).
3. Complete the activation checklist under **Settings → Account & Settings → Activation**:
   - PAN + name
   - Bank account (this is where ALL money settles)
   - Website/app details (put the Vercel URL; describe: "Home services marketplace connecting
     customers with verified professionals")
4. Activation usually takes 24–48 hours after KYC. **Test mode works immediately** — you don't
   wait for it.

---

## Part 2 — Full test with FAKE money first (Test Mode, ~20 min)

Razorpay's Test Mode is a complete sandbox: real UPI app screens, fake money.

### 2.1 Get test keys
Dashboard → **Settings → API Keys → Generate Test Key**. You get `rzp_test_...` and a secret.

### 2.2 Put them in Render
Render Dashboard → your API service → **Environment**:
```
RAZORPAY_KEY_ID = rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET = xxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET = any_long_random_string_you_invent
```
Save → service redeploys (~1 min).

### 2.3 Configure the webhook
Dashboard → **Settings → Webhooks → Add New Webhook**:
- URL: `https://localfix-bnx2.onrender.com/api/payments/webhook`
- Secret: same string as `RAZORPAY_WEBHOOK_SECRET` above
- Events: `payment.captured`, `payment.failed`
- Active ✅

### 2.4 Run the real flow
1. On your site: book any demo provider as a customer → complete the job (start OTP → end OTP)
2. My Bookings → **Pay online** → the real Razorpay checkout opens (blue, with test badge)
3. In test mode choose **UPI → "Success"** (simulated VPA) → pay
4. Verify, in order:
   - ✅ Checkout shows success
   - ✅ Your My Bookings shows payment recorded + email receipt arrived
   - ✅ Provider dashboard earnings show the amount minus 15%
   - ✅ Razorpay Dashboard → Transactions → payment is `Captured`
   - ✅ Razorpay Dashboard → Webhooks → 200 response logged

**Also test the failure path:** choose UPI → "Failure". The booking must stay unpaid, no receipt,
`payment.failed` webhook handled.

---

## Part 3 — REAL money test (₹1, your two accounts, ~10 min)

After activation is approved, Razorpay gives you **Live Mode**. The dashboard has a
Test/Live toggle in the top-right — switch it, then:

### 3.1 Generate LIVE keys
**Settings → API Keys → Generate Live Key** (`rzp_live_...`).

### 3.2 Update Render env
Replace the `rzp_test_` values with live keys. Keep the same webhook secret. Save → redeploy.

> ⚠️ **The webhook secret is shared between test and live webhooks only if you configure the
> live webhook too.** In Live mode, repeat step 2.3 once (same URL, same secret) — webhooks are
> configured per-mode.

### 3.3 The ₹1 real transfer
1. **Customer side:** your personal UPI app (GPay/PhonePe/Paytm — account A)
2. Book the cheapest thing → pay **₹1-style small amount** (or set a category's price to ₹10 in
   admin for a clean test — change it back after)
3. Pay with UPI from account A → real debit appears in your UPI app
4. **Provider side:** money settles to your Razorpay-linked bank (account B, the KYC bank) —
   check **Dashboard → Transactions → Settlements** (standard schedule: T+2/T+3 working days;
   Razorpay shows the exact expected date)
5. Confirm the booking shows paid, receipt email arrived, provider earnings show net of 15%

**What this proves:** real gateway → real bank rails → your commission logic — the whole loop.

> 💡 Refund the ₹1 afterwards from Dashboard → Payments → Refund if you want books clean.

### 3.4 About auto-splitting to providers (Route)
Right now (default): **Razorpay settles 100% to your bank**; the 85% owed to each provider is
tracked in your platform (`provider earnings`) and paid out by you — manually or by adding
payouts later. That's how most Indian marketplaces start.

**Route** (auto-transfer 85% straight to each provider's bank) needs a **registered business**
(GST/company) and Route onboarding. Your code already supports it — when you incorporate, set:
```
RAZORPAY_ROUTE_ENABLED = 1
```
and onboard providers via Razorpay's linked-account flow. Until then, leave it off — money is
still tracked to the rupee.

---

## Part 4 — Public-launch security checklist (already enforced + your habits)

Code-enforced (done):
- ✅ Server-side amounts, server-side ownership, server-side status gates
- ✅ Signature + API-double-check + atomicity + idempotent webhooks
- ✅ Rate limiting, NoSQL-injection sanitizing, fail-fast env validation
- ✅ Mock pay endpoint hard-disabled with real keys

Your habits (the part no code can do):
1. **Never commit keys.** They live only in Render env vars (and your local `backend/.env`, which
   is gitignored — verified).
2. **Rotate the key secret** if it ever appears in a screenshot/log.
3. **Admin account:** `IamAdmin` is demo-weak — before real strangers sign up, rotate it
   (one `node -e` command; ask me).
4. **Disputes:** refund from the Razorpay dashboard takes 1 click and is auto-logged — resolve
   customer issues there, not by editing the DB.
5. **Watch the webhook log** (Dashboard → Webhooks → last responses) after each real payment
   until you trust the flow — it's your ground truth.

---

## Quick reference — where money ends up

```
Customer pays ₹500 (UPI)
  └─ Razorpay collects ₹500
      ├─ YOU keep ₹75 (15% commission)      → settles to your KYC bank (T+2/3)
      └─ Provider owed ₹425                  → tracked in app; Route pays it
                                                automatically once enabled
```
