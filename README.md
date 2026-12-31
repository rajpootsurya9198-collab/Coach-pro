# CoachingPro — Centre Manager (v2, Testing Phase)

A fast, zero-backend coaching centre management web app built with plain HTML, Vanilla CSS, and modular JavaScript — ready for GitHub Pages and installable as an offline-capable PWA.

## What's Included (All Zero-Backend / Local-First)

- **Dashboard & Timetable:** Daily greeting, KPI cards, Revenue vs. Expenses 6-month SVG chart, today's scheduled classes, batch syllabus progress, upcoming fee deadlines, overdue enquiry follow-ups, and dropping attendance alerts.
- **Batches, Timetable & Syllabus:** Create/edit batches with weekly class days, timings, room, faculty assignment, default monthly fee, chapter-by-chapter syllabus checklist, and batch analytics.
- **Students & Parent Portal Links:** Roll numbers, class/school, parent name & WhatsApp, tags, search & multi-filter, tabbed student profile, score trajectory chart, recurring weak topics, and zero-backend **read-only Parent Portal links** (`#parent=...` hash snapshots).
- **Fee Ledger, Partial Payments, PDF Receipts & UPI QR:** Record full or partial installments with payment modes (`UPI`, `Cash`, `Bank Transfer`, `Card`), discounts, numbered PDF receipts (via `jsPDF`), scannable UPI QR codes (via `qrcode-generator`), and WhatsApp reminders.
- **Expenses & Monthly Profit:** Track rent, salaries, electricity, material, and marketing expenses alongside collected fees with a 6-month comparison chart.
- **Attendance & Holidays:** Daily roll-call (`Present` / `Absent` / `Late` + *Mark All Present*), holiday / cancelled class exclusions, monthly attendance heatmap, CSV export, drop warnings, and local-time scheduled WhatsApp report queue.
- **Homework Tracker:** Create assignments per batch, mark `Done` / `Late` / `Pending`, track completion %, and nudge parents on pending work.
- **Tests & Analytics:** Multi-topic tests with class average, highest/lowest, pass rate, ranked leaderboard, topic-wise average bars, recurring weak topics, CSV export, and branded PDF reports.
- **Enquiries / Lead CRM:** Funnel stages (`New`, `Contacted`, `Demo Scheduled`, `Follow-Up`, `Enrolled`, `Lost`), overdue follow-up badges, WhatsApp follow-ups, and **one-click conversion to student**.
- **Broadcast Queue:** Compose notices for all students, a specific batch, pending fees, low attendance, or active enquiries with copy/skip/next controls.
- **Settings, Staff, Templates & Backup:** Centre branding & logo upload, UPI ID & receipt prefix, editable WhatsApp templates with **English / Hinglish / Hindi** presets, teacher directory, **Owner vs. Teacher preview mode**, full **JSON Backup Export/Import** (Replace or Merge), **CSV exports**, and a **Try Demo Centre** pre-loaded workspace.

## Testing Phase Note

Because this build runs **without a backend**, all data is stored locally in the browser's `localStorage` under `coachingpro_data_v1` (existing v1 saves are automatically migrated). Passwords in local mode are for casual testing only — **do not rely on local storage for sensitive production credentials**. Use **Settings → Export JSON Backup** regularly while testing.

## Project Structure

```text
├── index.html          # Clean app shell & deferred CDN scripts (jsPDF, qrcode-generator)
├── styles.css          # Design system (Chalkboard Green, Warm Paper, Amber, Sage, Rust)
├── manifest.json       # Installable PWA manifest
├── sw.js               # Same-origin offline Service Worker
├── icons/              # 192px, 512px, and maskable app icons
└── js/
    ├── store.js        # LocalStorage layer, migration, calculations, backup, demo seeder
    ├── charts.js       # Zero-dependency SVG charts & holiday-aware heatmap
    ├── pdf.js          # Branded Test Report PDF, Fee Receipt PDF & UPI QR generator
    ├── views-core.js   # Login, Parent Portal, Shell, Dashboard, Batches, Students
    ├── views-ops.js    # Fees & Expenses, Attendance, Homework, Tests & Analytics
    ├── views-grow.js   # Enquiries CRM, Broadcast Queue, Settings & Templates
    ├── modals.js       # Interactive modal forms & tabbed student profile
    └── app.js          # Renderer, router, event wiring, scheduler & SW registration
```

## Local Fixes Over v1

- Persists logout (`DB.save()`) so refreshing doesn't re-authenticate.
- Escapes `cp_last_name` in the login input attribute and updates it on sign-in.
- Uses local calendar dates instead of UTC `toISOString().slice(0, 10)` to avoid midnight IST drift.
- Replaces the broken `blob:` Service Worker and inline `data:` manifest with real `sw.js` and `manifest.json` files.
