# CoachingPro — Centre Manager (v4: Modern SaaS UI + AI Studio + Backend Scaffold)

A fast coaching centre management web app built with plain HTML, Vanilla CSS, and modular JavaScript — ready for GitHub Pages and installable as an offline-capable PWA, with optional **Bring-Your-Own-Key Gemini AI** and a ready-to-deploy **Cloud Run + Firebase** backend in `backend/`.

## What's New in v4

### Option A — Zero-Key Features (Works Today on GitHub Pages)
- **Student Risk & Churn Radar:** Automatic 0–100 risk score per student combining low/dropping attendance, overdue or partial fees, low/dropping test scores, and pending homework — categorized into `High Risk`, `Watch`, and `Healthy` with suggested actions and WhatsApp outreach.
- **Combined Monthly Progress Card PDF:** Single-page A4 PDF per student (attendance, overall attendance, homework completion, recent tests, recurring weak topics, fee summary, risk status, mentor remarks, and signature lines).
- **Printable Student ID Cards PDF:** 2×4 A4 grid per batch with centre branding, student avatar badge, roll number, batch, contact phone, and QR code.
- **Fee Installment / EMI Plans:** Split any student's remaining fee balance into 2, 3, or 4 monthly EMIs inside Student Profile → Payments, and mark individual EMIs paid to automatically generate numbered receipts.
- **Printable A4 Monthly Attendance Register:** Landscape print-ready register showing `P` / `A` / `L` / `H` for every day of the month plus totals and attendance %.

### Option B — Bring-Your-Own-Key Gemini AI (No Backend Required)
- **AI Setup:** Enter your own Gemini API key (stored **only** in browser `localStorage` under `cp_ai_config_v1` — never committed or exported in JSON backups) or point to a Cloud Run proxy URL. Supports `gemini-helium` (default) and `gemini-3.5-flash-lite` via the Gemini Interactions API (`v1beta/interactions`).
- **Ask CoachingPro:** Chat Q&A over live centre data (with zero-key built-in local analytics fallback).
- **Personalized Test Feedback & 2-Week Plan:** Inside Test Report PDF modal, generate parent-friendly feedback and a 2-week study plan in English, Hinglish, or Hindi — embedded straight into the PDF (with structured offline fallback).
- **Worksheet + Answer Key Generator:** Generate printable practice worksheets and separate teacher answer keys as PDFs, or save directly into Homework.
- **Photo OCR Scanner (Gemini Vision):** Snap or upload a handwritten attendance register or marks sheet photo, match names against your roster, preview, and apply in one click.
- **Smart WhatsApp Copywriter:** Rewrite reminders and updates by tone (`Polite`, `Friendly`, `Firm`, `Urgent`) and language (`English`, `Hinglish`, `Hindi`) with offline fallback.
- **Voice-to-Action Command Bar:** Speak (Web Speech API) or type natural commands (e.g. `"mark Rohan absent and record 2500 UPI payment for Diya"`), preview parsed actions, and confirm to apply (with local parser fallback).

### Option C — Production Backend Scaffold (`backend/`)
- `backend/server.js` — Express + `@google/genai` Cloud Run AI proxy (`POST /api/ai`, `GET /healthz`), CORS allowlist, rate limiting, and optional Firebase Admin ID token verification.
- `backend/firestore.rules` — Owner-scoped prototype Firestore security rules.
- `backend/Dockerfile` & `backend/.env.example` — Ready for deployment to Google Cloud Run.

## Core Modules (v1–v3)

- **Modern Clean SaaS UI (v3):** Crisp Slate/Indigo design system (`#F8FAFC` canvas, `#FFFFFF` cards, `#E2E8F0` borders, `#4F46E5` accent), `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`, and Lucide-style stroke SVG icons (`js/icons.js`).
- **Dashboard, Batches & Syllabus, Students & Read-Only Parent Portal Links (`#parent=...`), Fees & Partial Payments with UPI QR PDF Receipts, Expenses & Monthly Profit, Attendance & Holidays Heatmap, Homework Tracker, Tests & Analytics, Enquiries CRM, Broadcast Queue, Settings/Templates/Backup, and Owner vs Teacher Preview Mode.**

## Project Structure

```text
├── index.html          # App shell & deferred CDN scripts (jsPDF, qrcode-generator)
├── styles.css          # v3 Modern Clean SaaS design system
├── manifest.json       # Installable PWA manifest
├── sw.js               # Same-origin offline Service Worker (v4.0.0)
├── icons/              # PWA icons
├── js/
│   ├── icons.js        # Crisp Lucide-style SVG icon library
│   ├── store.js        # LocalStorage layer, migration, calculations, backup, demo seeder
│   ├── charts.js       # Zero-dependency SVG charts & holiday-aware heatmap
│   ├── pdf.js          # Test Report, Fee Receipt, Progress Card, ID Cards & Worksheet PDFs
│   ├── ai-studio.js    # Risk Radar, Gemini Interactions client & zero-key fallbacks
│   ├── views-core.js   # Login, Parent Portal, Shell, Dashboard, Batches, Students
│   ├── views-ops.js    # Fees & Expenses, Attendance, Homework, Tests & Analytics
│   ├── views-grow.js   # Enquiries CRM, Broadcast Queue, Settings & Templates
│   ├── views-ai.js     # AI Studio tabs & Printable Attendance Register
│   ├── modals.js       # Interactive modal forms, EMIs, AI Test Report & Student Profile
│   └── app.js          # Renderer, router, event wiring, scheduler & SW registration
└── backend/            # Option C production Cloud Run + Firebase backend scaffold
    ├── package.json
    ├── server.js
    ├── firestore.rules
    ├── Dockerfile
    ├── .env.example
    └── README.md
```

## Security & Testing Notes

- All testing-phase data lives in browser `localStorage` (`coachingpro_data_v1`).
- BYO Gemini keys live strictly in `cp_ai_config_v1` inside your browser and are **excluded** from JSON backups.
- For production use, deploy `backend/` to Google Cloud Run so `GEMINI_API_KEY` stays server-side behind Firebase Auth.
