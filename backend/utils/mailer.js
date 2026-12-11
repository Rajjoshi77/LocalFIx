// ── Email delivery service ─────────────────────────────────────────────
// Providers (set EMAIL_PROVIDER in .env):
//   console  (default, dev) — logs the email to console + logs/emails.jsonl so
//             OTPs are testable without credentials
//   smtp     — any SMTP server (Gmail app password, etc.)
//   resend   — Resend HTTP API (https://resend.com, free tier 100/day)
//
// Non-throwing by design: an email failure must never break a booking flow.

import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";

const provider = (process.env.EMAIL_PROVIDER || "console").toLowerCase();
const from =
  process.env.EMAIL_FROM || "GlobalFix <onboarding@resend.dev>";

const logDir = path.join(process.cwd(), "logs");
fs.mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, "emails.jsonl");

// Visible dev inbox so you can read OTPs without any credentials
const record = (entry) => {
  try {
    fs.appendFileSync(logFile, JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n");
  } catch {}
};

let transporter = null;
if (provider === "smtp") {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS, // Gmail: use an App Password, not the login password
    },
  });
}

export const sendEmail = async ({ to, subject, html, text }) => {
  const entry = { provider, to, subject };
  try {
    if (provider === "resend") {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject,
          html: html || text,
        }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
      entry.ok = true;
    } else if (provider === "smtp" && transporter) {
      const info = await transporter.sendMail({ from, to, subject, html, text });
      entry.ok = true;
      entry.id = info.messageId;
    } else {
      // console provider (dev) — record the full body so OTPs are testable
      entry.ok = true;
      entry.mode = "console";
      entry.text = text;
      console.log(`\n📧 [dev email] → ${to}\nSubject: ${subject}\n${text || ""}\n`);
    }
  } catch (err) {
    entry.ok = false;
    entry.error = String(err.message || err);
    console.error("📧 email failed:", entry.error);
  }
  record(entry);
  return entry;
};

// ── Branded templates ──────────────────────────────────────────────────
const layout = (title, body) => `
<div style="font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#fafaf8;padding:24px">
  <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden">
    <div style="background:#2563eb;padding:20px 28px">
      <span style="color:#fff;font-size:18px;font-weight:700">Local<span style="color:#bfdbfe">Fix</span></span>
    </div>
    <div style="padding:28px">
      <h2 style="margin:0 0 12px;color:#18181b;font-size:20px">${title}</h2>
      ${body}
    </div>
    <div style="padding:16px 28px;border-top:1px solid #f4f4f5;color:#a1a1aa;font-size:12px">
      GlobalFix · Trusted home services across India
    </div>
  </div>
</div>`;

const otpBlock = (code, minutes) => `
  <p style="color:#52525b;font-size:14px">Use this verification code. It expires in ${minutes} minutes.</p>
  <div style="font-size:34px;letter-spacing:10px;font-weight:700;color:#2563eb;margin:16px 0;padding:16px;background:#eff6ff;border-radius:12px;text-align:center">${code}</div>
  <p style="color:#a1a1aa;font-size:12px">If you didn't request this, ignore this email.</p>`;

export const templates = {
  welcome: (name, code) => ({
    subject: "Welcome to GlobalFix — verify your email",
    text: `Hi ${name}, welcome to GlobalFix! Your email verification code is ${code} (valid 30 minutes).`,
    html: layout(
      "Welcome to GlobalFix!",
      `<p style="color:#52525b;font-size:14px">Hi ${name}, your account is ready. Verify your email to unlock everything.</p>
       ${otpBlock(code, 30)}`
    ),
  }),

  verifyEmail: (code) => ({
    subject: `Your GlobalFix verification code: ${code}`,
    text: `Your email verification code is ${code} (valid 30 minutes).`,
    html: layout("Verify your email", otpBlock(code, 30)),
  }),

  forgotPassword: (code) => ({
    subject: `Reset your GlobalFix password — code ${code}`,
    text: `Your password reset code is ${code} (valid 15 minutes). Never share it.`,
    html: layout(
      "Reset your password",
      `<p style="color:#52525b;font-size:14px">We received a request to reset your password.</p>
       ${otpBlock(code, 15)}
       <p style="color:#a1a1aa;font-size:12px">Never share this code — our team will never ask for it.</p>`
    ),
  }),

  passwordChanged: () => ({
    subject: "Your GlobalFix password was changed",
    text: "Your GlobalFix password was changed successfully. If this wasn't you, reset it immediately.",
    html: layout(
      "Password changed",
      `<p style="color:#52525b;font-size:14px">Your password was updated successfully. If this wasn't you, reset your password immediately.</p>`
    ),
  }),

  bookingAccepted: (businessName, date, slot, startOtp) => ({
    subject: `${businessName} accepted your booking — Start OTP ${startOtp}`,
    text: `${businessName} accepted your booking for ${date} (${slot}). Share Start OTP ${startOtp} only after they arrive at your address. Valid 30 minutes after they arrive.`,
    html: layout(
      "Booking accepted ✓",
      `<p style="color:#52525b;font-size:14px"><b>${businessName}</b> accepted your booking for <b>${date}</b> at <b>${slot}</b>.</p>
       <p style="color:#52525b;font-size:14px">When the professional arrives, share this <b>Start OTP</b> to begin the job:</p>
       ${otpBlock(startOtp, 30)}`
    ),
  }),

  jobStarted: (businessName, endOtp) => ({
    subject: `Job started — your End OTP is ${endOtp}`,
    text: `${businessName} has started the job. Share the End OTP ${endOtp} only when work is completed.`,
    html: layout(
      "Job started ⏱",
      `<p style="color:#52525b;font-size:14px"><b>${businessName}</b> has started working. A live timer is running on your booking.</p>
       <p style="color:#52525b;font-size:14px">Share this <b>End OTP</b> only after the work is completed to your satisfaction:</p>
       ${otpBlock(endOtp, 30)}`
    ),
  }),

  jobCompleted: (businessName, amount, minutes) => ({
    subject: `Job completed — invoice ₹${amount}`,
    text: `${businessName} completed your service in ${minutes} minutes. Final bill: ₹${amount}. Please rate your experience.`,
    html: layout(
      "Service completed 🎉",
      `<p style="color:#52525b;font-size:14px"><b>${businessName}</b> completed your service in <b>${minutes} min</b>.</p>
       <div style="margin:16px 0;padding:16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px">
         <p style="margin:0;color:#166534;font-size:13px">Final bill</p>
         <p style="margin:4px 0 0;color:#166534;font-size:26px;font-weight:700">₹${amount}</p>
       </div>
       <p style="color:#52525b;font-size:14px">Rate your experience in <b>My Bookings</b> — it keeps GlobalFix trusted for everyone.</p>`
    ),
  }),
};
