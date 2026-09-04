# ImpactTrack — NGO Donation Allocation & Fund Transparency Platform

> A production-architected web platform engineered to bring end-to-end transparency, itemized donor fund allocation, proof verification, and immutable audit tracking to non-profit donations.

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
5. **Immutable Audit Trail**: Append-only event logs for all administrative actions and fund releases.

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
- **Immutable Audit Trail**: View append-only system action logs with timestamps and actor details.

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
- **`audit_logs`**: Immutable append-only audit trail for administrative actions.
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
│   │   ├── audit/              # Immutable audit logging service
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
│   │   │   ├── checkout/       # 3-step checkout & simulated payment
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
│   │   ├── lib/api.ts          # API client with offline fallback seed
│   │   └── types/index.ts      # TypeScript interfaces
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚡ Getting Started & How to Run

### Prerequisites
- **Node.js**: v18+ (tested on Node 20 / 24)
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
   JWT_SECRET="impacttrack-super-secure-jwt-secret-key-2026"
   PORT=5000
   ```

---

### 2. Database Migration & Seeding

1. Synchronize the 18-entity schema with PostgreSQL:
   ```bash
   npx prisma db push
   ```

2. Populate the database with realistic test data (Causes, NGOs, Projects, Expenses, Invoices, Donations, Audit Trail):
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
| `POST` | `/api/donations/checkout` | Public / JWT | Submit donation allocation intent |
| `POST` | `/api/donations/manual` | Admin | Manually record cash/bank donation with instant receipt |
| `GET` | `/api/donations/track/:receiptNumber` | Public | Retrieve public transparent fund lifecycle timeline |
| `GET` | `/api/donations/my-donations` | JWT | Get donor contribution history |
| `POST` | `/api/expenses` | NGO / Admin | Log project expenditure with proof attachments |
| `PATCH` | `/api/expenses/:id/verify` | Admin | Verify vendor invoices and update project utilized meters |
| `GET` | `/api/admin/dashboard` | Admin | Platform stats, fund totals, and recent audit logs |
| `GET` | `/api/admin/audit-logs` | Admin | Query immutable system audit logs |
| `GET` | `/api/chat/project/:projectId/messages` | Public | Load project Q&A discussion history |

---

## 🧪 Verification & Build Commands

To verify both applications before deployment or submission:

### 1. Backend Typecheck & Build
```bash
cd backend
npx tsc
```
*(Expected output: 0 errors)*

### 2. Frontend Production Build
```bash
cd frontend
npm run build
```
*(Expected output: 10 static & dynamic routes compiled with 0 errors)*

---

## 📄 License

This project was developed for educational, demonstration, and research purposes.
