# ImpactTrack — NGO Donation Allocation & Fund Transparency Platform

> A web platform for itemized donor fund allocation, published expense evidence, and NGO project tracking.

---

## 🌟 Table of Contents

- [Overview](#-overview)
- [Core Features](#-core-features)
- [System Architecture](#-system-architecture)
- [Database Schema (18 Entities)](#-database-schema-18-entities)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started & How to Run](#-getting-started--how-to-run)
  - [Prerequisites](#prerequisites)
  - [1. Backend Setup](#1-backend-setup)
  - [2. Database Migration & Seeding](#2-database-migration--seeding)
  - [3. Frontend Setup](#3-frontend-setup)
  - [Default Test Credentials](#default-test-credentials)
- [REST API Reference](#-rest-api-reference)
- [Verification & Build Commands](#-verification--build-commands)

---

## 📖 Overview

Donors often contribute to charities without knowing how their funds are spent or when they reach the beneficiaries. **ImpactTrack** solves this trust deficit through:

1. **Itemized Allocation Engine**: Donors customize how their funds are distributed across specific budget categories (e.g., tablet kits, solar power, teacher training) rather than giving to a blind pool.
2. **Transparent Fund Lifecycle**: Every donation is issued an audit tracking ID (`IMP-2026-XXXXX`) mapping fund movements across 5 clear lifecycle stages.
3. **Verified Proof Gallery**: NGOs upload vendor invoices, delivery photos, and receipts which are audited by system admins before fund release.
4. **Admin Manual Payment Portal**: Record offline cash, cheque, and bank donations with instant ledger updates.
5. **Audit Trail**: Application audit records for financial and administrative actions.

---

## 🚀 Core Features

### 1. Donor Allocation Engine
- Donors select specific line-item funding goals with live sliders.
- Displays dynamic unit costs (e.g., *₹5,000 provides 1 Student Tablet Kit*).
- Enforces server-side validation ensuring allocation sum equals total donation.

### 2. Live Transparent Fund Tracking (`/track/:trackingNumber`)
- Interactive 5-stage lifecycle timeline:
  `Received` ➔ `Allocated` ➔ `Procurement` ➔ `Evidence Uploaded` ➔ `Verified & Closed`.
- Downloadable vendor receipts and tax invoices attached to each stage.
- Real-time transparency score computed dynamically.

### 3. Admin Financial & Audit Console (`/dashboard/admin`)
- **Manual Payment Portal**: Log offline cash, UPI, cheque, and bank transfers directly into the database.
- **Proof Audit Queue**: Review and verify/reject uploaded NGO expense receipts and delivery photos.
- **Audit Trail**: View system action logs with timestamps and actor details.

### 4. Interactive Project Transparency Hub (`/projects/:slug`)
- Multi-tab breakdown:
  1. *Dynamic Allocation Sliders*
  2. *Fund Utilization & Attached Vendor Invoices*
  3. *Milestone Progress Updates with Photo Gallery*
  4. *Real-time Q&A Discussion Chat powered by Socket.IO*

### 5. Role-Based Access Control
- Supported roles: `DONOR`, `NGO_ADMIN`, `ADMIN`, `SUPER_ADMIN`.
- Guarded endpoints using NestJS `@Roles()` decorators and `RolesGuard`.

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js 16 Frontend                      │
│   (App Router, Tailwind CSS v4, Lucide Icons, Socket.IO)   │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / WebSocket
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                    NestJS 11 Backend                        │
│   (Express, Global Auth Guard, Roles Guard, Audit Service)  │
└──────────────────────────────┬──────────────────────────────┘
                               │ Prisma ORM (v6)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│              Supabase PostgreSQL Database                   │
│   (18 Normalized Entities, Decimal(12,2) Currency Precision)│
└─────────────────────────────────────────────────────────────┘
```

---

## 🗄 Database Schema (18 Entities)

All monetary fields use PostgreSQL `Decimal(12,2)` precision to eliminate floating-point rounding errors:

- **`users`**: Donors, NGO admins, and platform auditors.
- **`ngos`**: Registered NGO profiles, 80G/12A verification status, and documents.
- **`ngo_members`**: Multi-admin membership join table (`OWNER`, `ADMIN`, `MEMBER`).
- **`causes`**: First-class cause categories (*Education*, *Healthcare*, *Food*, *Relief*, etc.).
- **`projects`**: Initiatives with funding goals, raised amount, and utilized amount.
- **`funding_categories`**: Budget line-items with unit costs and utilized counters.
- **`donations`**: Donation records with unique `receiptNumber` (`IMP-2026-XXXXX`).
- **`donation_allocations`**: Itemized category breakdowns per donation.
- **`expenses`**: NGO expenditures linked to specific funding categories.
- **`evidence`**: Invoices, receipts, and photo proofs attached to expenses.
- **`milestones`**: Project execution milestones and completion timestamps.
- **`project_updates`**: NGO progress posts and photos.
- **`donation_events`**: Chronological activity event stream for each donation.
- **`audit_logs`**: System audit records for administrative actions.
- **`notifications`**: In-app user notifications.
- **`project_followers`**: Bookmark & follow relation for projects.
- **`chat_messages`**: Real-time project Q&A messages.

---

## 💻 Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide React, Axios, Socket.IO Client.
- **Backend**: NestJS 11, Express, Prisma ORM, Passport JWT, BcryptJS, Class-Validator, Class-Transformer, Socket.IO Gateway.
- **Database**: PostgreSQL on Supabase (with connection pooling).
- **Language**: TypeScript 5.

---

## 📁 Project Structure

```
NITS--NGO-Impact-Tracker/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # 18 normalized models with Decimal precision
│   │   └── seed.ts             # Comprehensive database seed script
│   ├── src/
│   │   ├── admin/              # Admin dashboard KPI & audit logs controller
│   │   ├── audit/              # Audit logging service
│   │   ├── auth/               # JWT authentication & registration
│   │   ├── causes/             # Cause category taxonomy
│   │   ├── chat/               # Real-time WebSocket gateway & REST messages
│   │   ├── common/             # Roles guard, JWT guard, decorators, filters
│   │   ├── donations/          # Donation checkout & manual admin entry portal
│   │   ├── expenses/           # NGO expense submissions & admin verification
│   │   ├── milestones/         # Project milestones management
│   │   ├── ngos/               # NGO registration & member management
│   │   ├── notifications/      # User alert notifications
│   │   ├── prisma/             # Global Prisma ORM service
│   │   ├── projects/           # Project CRUD & transparency calculation
│   │   ├── updates/            # NGO project progress updates
│   │   ├── app.module.ts       # Global module configuration
│   │   └── main.ts             # API entrypoint (port 5000)
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── cart/           # Itemized donation basket
│   │   │   ├── checkout/       # Atomic pending contribution requests
│   │   │   ├── dashboard/
│   │   │   │   ├── admin/      # Admin manual portal & invoice audit queue
│   │   │   │   ├── donor/      # Donor contribution history & receipts
│   │   │   │   └── ngo/        # NGO expenditure logging & update form
│   │   │   ├── projects/[slug]/# Interactive project transparency & sliders
│   │   │   ├── track/          # Tracking number search
│   │   │   │   └── [trackingNumber]/ # Transparent fund lifecycle page
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx        # Homepage, discovery & cause filters
│   │   ├── components/         # Navbar, Footer
│   │   ├── lib/api.ts          # Typed API client
│   │   └── types/index.ts      # TypeScript interfaces
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚡ Getting Started & How to Run

### Prerequisites
- **Node.js**: 24 LTS recommended (used by CI)
- **npm** or **yarn** / **pnpm**
- A **PostgreSQL database** (or free Supabase project)

---

### 1. Backend Setup

1. Open a terminal and navigate to `backend/`:
   ```bash
   cd backend
   npm install
   ```

2. Configure environment variables in `backend/.env`:
   ```env
   DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@[POOLER_HOST]:5432/postgres"
   JWT_SECRET="<unique, high-entropy secret>"
   PORT=5000
   CORS_ORIGINS="http://localhost:3000"
   ```

---

### 2. Database Migration & Seeding

1. Synchronize the 18-entity schema with PostgreSQL:
   ```bash
   npx prisma db push
   ```

2. For an empty, disposable development database, set `ALLOW_DEMO_SEED=1` in `backend/.env` and optionally seed the sample records:
   ```bash
   npx prisma db seed
   ```

3. Start the NestJS backend server:
   ```bash
   npm start
   # Or for development with hot reload:
   npm run start:dev
   ```
   *Backend API will be running on `http://localhost:5000/api`*

   Hot reload writes to `backend/build/dev`, so running a production build can safely regenerate `backend/dist`. Restart an existing watcher after changing the build configuration or `backend/.env`.

   For a Supabase `P1001` startup error, check that the project is active and that `DATABASE_URL` matches the Session pooler connection in the project's **Connect** dialog. [Supabase Prisma connection troubleshooting](https://supabase.com/docs/guides/database/prisma/prisma-troubleshooting)

---

### 3. Frontend Setup

1. Open a second terminal and navigate to `frontend/`:
   ```bash
   cd frontend
   npm install
   ```

2. Configure environment variables in `frontend/.env.local` (optional, defaults to localhost:5000):
   ```env
   NEXT_PUBLIC_API_URL="http://localhost:5000/api"
   NEXT_PUBLIC_SOCKET_URL="http://localhost:5000"
   ```

3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   *Open [http://localhost:3000](http://localhost:3000) in your browser.*

---

### 🔑 Default Test Credentials

These accounts are for a disposable demo database. One-click login is available only in development with `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true`. If a shared database was seeded with these credentials, rotate or disable those accounts before using it for real data.

| Role | Email | Password | Access / Features |
|:-----|:------|:---------|:------------------|
| **System Admin** | `admin@impacttrack.org` | `admin123` | Access to `/dashboard/admin`, manual cash entry portal, expense verification queue, and immutable audit logs |
| **NGO Admin (Shiksha)** | `shiksha@ngo.org` | `password123` | Access to `/dashboard/ngo`, expense logger, and project updates |
| **NGO Admin (Aarogya)** | `aarogya@ngo.org` | `password123` | Access to Healthcare initiatives |
| **Donor** | `rohit.mehta@example.com` | `password123` | Access to `/dashboard/donor`, receipt `IMP-2026-10042` |

---

## 📡 REST API Reference

| Method | Endpoint | Access | Description |
|:-------|:---------|:-------|:------------|
| `POST` | `/api/auth/register` | Public | Register new donor account |
| `POST` | `/api/auth/login` | Public | Login and receive JWT token |
| `GET` | `/api/auth/me` | JWT | Get authenticated profile |
| `GET` | `/api/causes` | Public | List all cause categories |
| `GET` | `/api/projects` | Public | Discover active initiatives (filters: `causeSlug`, `search`, `page`) |
| `GET` | `/api/projects/:slug` | Public | Detailed project data with budget categories & milestones |
| `GET` | `/api/projects/:idOrSlug/transparency` | Public | Aggregated transparency metrics & expense breakdowns |
| `POST` | `/api/donations/checkout/batch` | Donor / Admin | Save an idempotent cart of pending contribution requests |
| `GET` | `/api/donations/pending` | Admin | List pending requests for external payment reconciliation |
| `PATCH` | `/api/donations/:id/settlement` | Admin | Record a reconciled external payment, close an unpaid request, or record a completed refund |
| `POST` | `/api/donations/manual` | Admin | Manually record cash/bank donation with instant receipt |
| `GET` | `/api/donations/track/:receiptNumber` | Public | Retrieve public transparent fund lifecycle timeline |
| `GET` | `/api/donations/my-donations` | JWT | Get donor contribution history |
| `POST` | `/api/expenses` | NGO / Admin | Log project expenditure with proof attachments |
| `PATCH` | `/api/expenses/:id/verify` | Admin | Verify vendor invoices and update project utilized meters |
| `GET` | `/api/admin/dashboard` | Admin | Platform stats, fund totals, and recent audit logs |
| `GET` | `/api/admin/audit-logs` | Admin | Query system audit records |
| `GET` | `/api/admin/ledger-report` | Admin | Compare stored balances with confirmed allocations and verified expenses |
| `GET` | `/api/chat/project/:projectId/messages` | Public | Load project Q&A discussion history |

---

## Contribution settlement and reconciliation

Checkout groups the cart into one payment request per NGO. A single request can fund several projects from that NGO. Donors arrange a separate payment with each NGO using the displayed subtotal. Under **Admin → Transactions**, reconcile each request with its external reference and exact received amount. The API records settlement, allocations, and the audit entry together. Use **Record offline payment** for a payment without a prior request. Refunds are recorded after they occur externally, and the API rejects a refund if reversing its allocation would make the funding category underfunded.

Use **Admin → Ledger report** to find differences between stored balances and ledger records. Review historical payments against original payment evidence and enter the verified reference and amount. Verification records the administrator and preserves existing balances. Investigate entries with missing payment evidence or incorrect balances before release. Older tracking IDs require sign-in and access to the contribution.

NGOs can attach HTTPS links to expenses. To enable direct uploads, configure `SUPABASE_EVIDENCE_URL`, `SUPABASE_EVIDENCE_BUCKET` and the legacy server-only `SUPABASE_EVIDENCE_SERVICE_ROLE_KEY` in the backend. Use a [private Supabase bucket](https://supabase.com/docs/guides/storage/buckets/fundamentals) with a 5 MB limit and PDF, JPEG, and PNG enabled. The app serves verified files on published projects through a checked download endpoint. Use redacted copies for evidence that can be published. NGO registration documents are reviewed separately through the restricted admin queue.

## Production release checks

- Set an explicit `DATABASE_URL` for the target PostgreSQL or Supabase database. On an empty production schema, run `npx prisma migrate deploy` from `backend/`. Use a clean production database for public data. For an existing schema, compare it with the committed baseline before adopting migration history. Keep demo accounts and sample payments in a development database.
- On a fresh production schema, set `IMPACTTRACK_BOOTSTRAP_ADMIN_EMAIL`, `IMPACTTRACK_BOOTSTRAP_ADMIN_NAME` and `IMPACTTRACK_BOOTSTRAP_ADMIN_PASSWORD` in your deployment environment. Run `npm run release:bootstrap-admin` from `backend/` and clear the bootstrap variables once the administrator can sign in. The bootstrap command requires an explicit `DATABASE_URL` and creates the first administrator and audit entry together.
- Set `NODE_ENV=production`, generate a random `JWT_SECRET` of at least 32 bytes, and specify the deployed frontend's HTTPS origin in `CORS_ORIGINS`. The production API refuses to start when known demo credentials are active.
- Set `NEXT_PUBLIC_API_URL` to the deployed HTTPS API base ending in `/api` and `NEXT_PUBLIC_SOCKET_URL` to the deployed HTTPS Socket.IO origin. Run `npm run build:release` from `frontend/` so those endpoints are validated before Next.js bundles them for browsers.
- The API rate limiter runs per process. Apply shared limits at the ingress for deployments with multiple replicas and restrict direct access to the API service. Set `TRUST_PROXY_HOPS` to the exact number of trusted hops only when all traffic goes through that fixed path.
- The backend connects directly to PostgreSQL. Disable public Data API access for app tables and check that the Supabase browser roles and `PUBLIC` have no direct grants. Confirm evidence bucket policies give browser roles no direct access to this bucket. [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api)
- With the target environment supplied to the backend, run `npm run release:check`. It checks deployment settings, table grants, demo credentials, sample payments, administrator availability, ledger consistency, and configured bucket metadata. Verify historical payments against original records. If verified spending exceeds funded allocations, reconcile the underlying transactions before adjusting balances.
- Run the release workflow on the candidate and verify checkout, payment reconciliation, and the donor, NGO, and administrator workspaces in a staging browser before publishing. The CI integration test starts the production API against disposable PostgreSQL and exercises the settlement flow.

For the isolated `impacttrack_production` schema, deploy the scoped API connection from the deployment secret store. Use the schema owner connection for Prisma migrations. Keep the production schema out of Supabase’s exposed Data API schemas, and grant the API role access to app tables added by future migrations. The API role can read and add audit entries, and updates and deletes require the schema owner.

When hosting is configured, run the backend preflight with the actual frontend origin, build the frontend with its deployed API endpoints, and smoke-test both hosts over HTTPS. Add verified production organizations and projects before accepting contributions.

## 🧪 Verification & Build Commands

To verify both applications before deployment or submission:

### 1. Backend Typecheck & Build
```bash
cd backend
npm run build
npm test
```
*(Expected output: 0 errors)*

### 2. Frontend Production Build
```bash
cd frontend
npm run build
npm run lint
```

---

## 📄 License

This project was developed for educational, demonstration, and research purposes.
