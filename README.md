# Maa Akshara Publications — Journal Publishing Platform

A modern, full-stack, production-ready **Journal Publishing Website** built with **React.js (Vite + Tailwind CSS)**, **Node.js + Express.js**, **Supabase (PostgreSQL + Private Storage)**, **Razorpay Payment Gateway**, and a **hardened PDF.js Canvas Reader**.

> Existing static HTML prototype files in the root folder were preserved untouched so nothing from your original site was lost. The full-stack application lives in `client/`, `server/`, and `supabase/`.

---

## Key Features

1. **Editorial Storefront (`client/`)**
   - **Home**: Hero showcase with 3D journal stack, flagship *Libra-Tech World* Index Preview spotlight, Featured Journals, How It Works flow, Research Categories, All-Access Subscription Plans, Newsletter signup, and dark mode toggle.
   - **Journal Library (`/journals`)**: Search by title/ISSN/volume/keyword, filter by category and year, sort by newest, popular, price, or title.
   - **Categories (`/categories` & `/categories/:slug`)**: Discipline overview and filtered listings.
   - **About & Contact (`/about`, `/contact`)**: Editorial mission, standards, FAQ, and database-backed contact form routed to the Admin Panel.
   - **Legal Policies (`/policy/:type`)**: Privacy Policy, Terms & Conditions, Refund Policy, and Copyright / View-Only Notice.

2. **Free Index / Preview Page**
   - Visitors can view the **Index / Table of Contents** of every journal for free — including *Libra-Tech World* (Vol. 2, Issue 1, 2026, ISSN `3107-7072 (Print)`, all 8 authentic research papers and `journal-index.png`).
   - Full journal PDF paths are **never** exposed in public API responses or static directories.

3. **Authentication & Role-Based Access Control**
   - Registration, Login, Logout, Profile editing, Password change.
   - `bcryptjs` password hashing (12 rounds), signed JWT (`httpOnly` cookie + `Authorization: Bearer` header), and strict `requireAdmin` middleware for `/api/admin/*`.

4. **Razorpay Payment Gateway & Subscriptions**
   - Server-side authoritative pricing (clients cannot tamper with price).
   - `POST /api/payments/create-order` → Razorpay Checkout → `POST /api/payments/verify` with timing-safe **HMAC-SHA256** verification.
   - Webhook handler (`POST /api/payments/webhook`) verified with raw request body.
   - Automated entitlement activation (`user_journal_access` or `subscriptions`).
   - Payment history table + printable receipt modal in the User Dashboard.
   - When Razorpay keys are blank and `ALLOW_DEMO_MODE=true`, a clearly labelled **Sandbox Checkout Simulator** lets you test end-to-end verification and instant unlocking locally.

5. **Hardened Browser-Based PDF Reader (`/reader/:slug`)**
   - Fetches PDF bytes via short-lived signed session token (`POST /api/reader/session/:slug` → `GET /api/reader/stream/:journalId` with `X-Reader-Token`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`).
   - Renders using **PDF.js onto HTML5 `<canvas>`** (no native browser PDF viewer toolbar or `<iframe src="*.pdf">`).
   - Bakes a **semi-transparent diagonal watermark** containing the logged-in user's name, email, ID, and date directly onto each canvas page.
   - Disables right-click, text selection, drag/drop, copy/cut, `Ctrl/Cmd+P`, `Ctrl/Cmd+S`, `Ctrl/Cmd+C`, `Ctrl/Cmd+U`, `Ctrl/Cmd+Shift+I/J/C`, `F12`, and suppresses printing via `@media print`.
   - Includes a blur privacy shield when the browser window loses focus, plus Table of Contents jump links, zoom, night reading filter, fullscreen mode, and saved reading progress.
   - *Security honesty note:* Browser-based readers cannot physically block OS-level screenshots or a phone camera photographing the screen; dynamic watermarking and strict server-side access checks provide strong deterrence and traceability.

6. **User Dashboard (`/dashboard`)**
   - Unlocked journal shelf with instant "Read Now", active subscription status, plan upgrades, payment history + printable receipts, and profile/password management.

7. **Admin Panel (`/admin`)**
   - **Analytics**: KPI cards, Recharts monthly revenue bar chart, top journals by revenue/views, and recent transactions.
   - **Journals & PDFs**: Create/edit/delete journals, upload **full PDF** (private storage), **cover image**, **free preview image**, optional **preview PDF**, configure journal-wise pricing/MRP, publish/feature flags, and structured Table of Contents editor.
   - **Categories**: Create, edit, delete categories and colors.
   - **Users & Access**: Toggle `user`/`admin` roles, suspend/activate accounts, manually grant or revoke journal access.
   - **Payments**: Full Razorpay transaction ledger with CSV export.
   - **Subscriptions**: Manage plans and active user subscriptions.
   - **Enquiries**: Track Contact page submissions (`new`, `replied`, `closed`).

---

## Project Structure

```text
maa-akshara/
├── client/                  # React 18 + Vite + Tailwind CSS + PDF.js + Recharts
│   ├── public/assets/       # Editorial SVG covers + journal-index.png
│   └── src/
│       ├── components/      # Layout, JournalCard, CheckoutModal, Toast, ProtectedRoute
│       ├── context/         # AuthContext, ThemeContext
│       ├── lib/             # api.js, format.js
│       └── pages/           # Home, Library, Categories, JournalDetail, SecureReader,
│                            # Auth, Dashboard, Admin, About, Contact, Policy
├── server/                  # Node.js + Express.js API
│   ├── src/
│   │   ├── config/env.js
│   │   ├── lib/             # db.js (Supabase + local JSON fallback), storage.js, security.js
│   │   ├── middleware/      # auth.js, errorHandler.js
│   │   ├── routes/          # auth, journals, payments, reader, dashboard, admin
│   │   ├── scripts/         # generateSamplePdfs.js
│   │   └── index.js
│   └── storage/             # private/ (protected PDFs), previews/, covers/
├── supabase/
│   ├── schema.sql           # Complete PostgreSQL schema + RLS + Storage buckets
│   └── seed.sql             # Categories, plans, and Libra-Tech World Vol. 2 Issue 1
├── Dockerfile
├── docker-compose.yml
├── render.yaml
├── vercel.json
└── .env.example
```

---

## Quick Start (Local Development)

The project automatically uses a local persistent JSON store (`server/data/db.json`) and private disk storage (`server/storage/private/`) when Supabase keys are left blank, so you can run and test everything right away!

### 1. Install Dependencies & Generate Sample PDFs
```bash
npm run install:all
npm run seed:pdfs
```

### 2. Start Backend & Frontend (two terminals)
```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — React Vite App (http://localhost:5173)
npm run dev:client
```

### 3. Evaluation Accounts (Local Mode)
- **Admin:** `admin@maaakshara.in` / `Admin@123456`
- **Reader (owns *Libra-Tech World*):** `reader@maaakshara.in` / `Reader@123456`

---

## Production Setup (Supabase + Razorpay)

### Step 1: Supabase
1. Create a new Supabase project.
2. Open **SQL Editor** and run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Confirm two Storage buckets exist under **Storage**:
   - `journal-pdfs` (**Private** — never set to public)
   - `journal-assets` (**Public** — covers and free index previews only)
4. Copy your `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_ANON_KEY` into `server/.env`. (Keep `SUPABASE_SERVICE_ROLE_KEY` strictly server-side!)

### Step 2: Razorpay
1. Create a Razorpay account and generate API keys under **Settings → API Keys** (use Test keys first, then Live keys).
2. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` to `server/.env`.
3. Set `ALLOW_DEMO_MODE=false` in production.
4. Configure a webhook in Razorpay pointing to `https://YOUR_API_DOMAIN/api/payments/webhook` subscribed to `payment.captured`, `order.paid`, and `payment.failed`.

### Step 3: Deploy
- **Single-service (Docker / Render):** Use `Dockerfile` or `render.yaml` — Express automatically serves the built `client/dist` alongside `/api/*`.
- **Split hosting (Vercel + Render):** Deploy `server/` on Render and `client/` on Vercel using `vercel.json` (update the API rewrite URL to your deployed backend domain).
