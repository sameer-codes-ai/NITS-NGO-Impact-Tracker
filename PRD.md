# NGO Donation Allocation System

## 1. Product Overview

### Product Name

**NITS-NGO-Impact-Tracker** — NGO Donation & Fund Transparency Platform

### Product Vision

Create a transparent donation ecosystem where donors can **choose exactly what their money supports, make donations securely, and track how those funds are utilized** by NGOs.

### Core Value Proposition

> **Donate → Allocate → Track → See Impact**

Unlike traditional donation platforms where donors make a payment and receive a generic confirmation, ImpactTrack provides visibility into the complete lifecycle of a donation.

---

# 2. Problem Statement

Donors often lack visibility into what happens after they contribute money to an NGO.

Common problems include:

* Donors don't know exactly where their money was allocated.
* NGOs may provide limited or delayed utilization updates.
* Donors cannot easily compare different causes/projects.
* There is little real-time visibility into project progress.
* Trust and transparency are major barriers to recurring donations.
* NGO communication with donors is often fragmented.

### Problem Opportunity

Build a centralized platform that connects:

**Donor → Donation → Allocation → NGO → Project → Utilization → Impact**

The platform should make donation allocation and utilization understandable even to a first-time donor.

### Tech Stack
* Frontend
Next.js
TypeScript
Tailwind CSS
shadcn/ui

* Backend
NestJS
TypeScript
REST API
Socket.IO

* Database
PostgreSQL
Prisma ORM

* Authentication
Clerk / Auth.js

* Payments
Razorpay

* Storage
Cloudinary / S3

* Charts
Recharts

* Deployment
Vercel
+
Render/Railway

---

# 3. Objectives

### Primary Objectives

1. Allow users to discover NGO causes and projects.
2. Allow donors to select exactly how their contribution should be allocated.
3. Provide a simple and secure donation checkout.
4. Provide transparent fund-utilization tracking.
5. Allow NGOs to publish project updates and evidence.
6. Enable direct communication between NGOs and donors.
7. Build donor trust through measurable impact metrics.

### Secondary Objectives

* Encourage recurring donations.
* Increase donor retention.
* Help NGOs demonstrate accountability.
* Create a standardized transparency score for projects.
* Provide NGOs with analytics about donations and project performance.

---

# 4. Target Users

## Donors

People who want to financially support social causes but want visibility into how their money is used.

### Donor Needs

* Discover trustworthy causes.
* Understand project requirements.
* Choose where money goes.
* Donate easily.
* Track utilization.
* Receive updates.
* See measurable impact.

---

## NGO Administrators

Organizations responsible for managing projects, donations and fund utilization.

### NGO Needs

* Create projects.
* Define funding requirements.
* Receive donations.
* Record expenditures.
* Upload utilization evidence.
* Communicate project updates.
* Monitor fundraising progress.

---

## Platform Administrators

Responsible for maintaining platform integrity.

### Admin Needs

* Verify NGOs.
* Moderate projects.
* Monitor transactions.
* Detect suspicious activity.
* Resolve disputes.
* Manage users.

---

# 5. User Journey

### Donor Journey

**Homepage**

↓

**Explore Causes**

↓

**Select Project**

↓

**View Project Details**

↓

**Choose Allocation**

↓

**Add to Donation Cart**

↓

**Checkout**

↓

**Payment**

↓

**Donation Confirmation**

↓

**Track Fund Utilization**

↓

**Receive NGO Updates**

↓

**View Impact**

---

# 6. Core Product Modules

## 6.1 Homepage

The homepage acts as the discovery layer.

### Components

* Hero section
* Featured causes
* Active NGO projects
* Urgent campaigns
* Recently funded projects
* Impact statistics
* Transparency highlights
* Search
* Category filters
* NGO verification indicators

### Example Categories

* Education
* Healthcare
* Food
* Disaster Relief
* Environment
* Animal Welfare
* Women Empowerment
* Rural Development
* Child Welfare

---

# 7. Cause / Project Discovery

Users can browse individual NGO projects.

### Project Card

Each project should display:

* Project name
* NGO name
* NGO verification status
* Location
* Cause category
* Funding goal
* Amount raised
* Percentage funded
* Deadline
* Number of donors
* Transparency score
* Short description

### Filters

* Cause
* Location
* Funding status
* Urgency
* NGO
* Project size
* Transparency score

---

# 8. Project Details Page

The project page is the primary trust-building interface.

### Information

* Project description
* Problem being addressed
* Project objectives
* Target beneficiaries
* Location
* Required funding
* Current funding
* Funding breakdown
* Timeline
* NGO information
* Expected impact
* Past project performance
* Transparency score

### Funding Breakdown

Example:

| Allocation       |      Required |
| ---------------- | ------------: |
| Food             |       ₹50,000 |
| Medical supplies |       ₹30,000 |
| Transportation   |       ₹10,000 |
| Administration   |       ₹10,000 |
| **Total**        | **₹1,00,000** |

---

# 9. Donation Allocation System

This is one of the platform's key differentiators.

Instead of simply entering:

> Donate ₹1,000

the donor can choose:

> ₹500 → Food
> ₹300 → Medical supplies
> ₹200 → Education materials

### Allocation Interface

Users can:

* Select predefined allocation categories.
* Enter custom amounts.
* View remaining project requirements.
* See allocation percentages.
* Add multiple projects to a donation cart.

### Example

**Donation Amount: ₹2,000**

* Education — ₹800
* Food — ₹600
* Medical — ₹400
* Transportation — ₹200

**Total: ₹2,000**

---

# 10. Donation Cart

The cart stores selected donation allocations.

### Cart Features

* Multiple projects.
* Multiple NGOs.
* Allocation breakdown.
* Edit donation amount.
* Remove allocation.
* Total donation amount.
* Platform fee (if applicable).
* Tax/deduction information.
* Estimated impact.

### Example

**Your Donation**

Project A
→ Education: ₹500

Project B
→ Food: ₹300

Project C
→ Medical: ₹700

**Total Donation: ₹1,500**

---

# 11. Checkout

Simple three-step checkout.

### Step 1 — Donation Review

Display:

* Projects
* NGOs
* Allocation
* Donation amount
* Fees
* Total

### Step 2 — Donor Details

* Name
* Email
* Phone
* Billing information
* Anonymous donation option

### Step 3 — Payment

Support:

* UPI
* Credit/Debit Card
* Net Banking
* Wallets

### Post-Payment

Generate:

* Donation ID
* Digital receipt
* Allocation summary
* Tax receipt where applicable
* Tracking page

---

# 12. Donation Tracking

Every donation receives a unique tracking ID.

Example:

**Donation #IMP-2026-10482**

### Tracking Timeline

**Donation Received**
↓
**Funds Allocated**
↓
**Project Procurement**
↓
**Funds Utilized**
↓
**Evidence Uploaded**
↓
**Project Milestone Completed**

This provides donors with a clear lifecycle of their contribution.

---

# 13. Transparency Dashboard

The transparency dashboard is the **signature feature** of the platform.

### Dashboard Metrics

* Total donations
* Total funds received
* Funds utilized
* Funds remaining
* Percentage utilized
* Number of beneficiaries
* Project completion percentage
* Number of updates
* Last update date

### Fund Flow Visualization

Example:

**₹10,00,000 Raised**

→ ₹6,00,000 Medical Supplies
→ ₹2,00,000 Food
→ ₹1,00,000 Transportation
→ ₹50,000 Equipment
→ ₹50,000 Remaining

---

# 14. Fund Utilization

NGOs can record how funds are spent.

Each expenditure should contain:

* Amount
* Category
* Date
* Description
* Vendor/recipient where appropriate
* Supporting document
* Invoice/receipt
* Project milestone

### Example

**₹25,000 — Medical Supplies**

Date: 12 Aug 2026
Category: Medical Equipment
Status: Verified
Evidence: Invoice + photographs

---

# 15. Evidence & Verification

To increase trust, NGOs can upload supporting evidence.

### Evidence Types

* Receipts
* Invoices
* Photographs
* Videos
* Project reports
* Beneficiary statistics
* Procurement documents

### Verification Status

🟢 Verified
🟡 Pending Verification
🔴 Flagged

Platform administrators can review submitted evidence.

---

# 16. NGO Updates / Chat

NGOs can communicate project progress.

### Update Types

* Text
* Images
* Videos
* Documents
* Milestone updates

### Example

> **Project Update — 18 Aug**

> 85 children have received their school kits. ₹42,500 of the allocated ₹50,000 has been utilized.

### Chat

Donors can interact with NGOs through a moderated messaging system.

Features:

* Donor → NGO messaging
* NGO announcements
* Project-specific conversations
* Notifications
* Report/block functionality

---

# 17. Impact Tracking

The system should translate financial contributions into understandable outcomes.

Instead of only showing:

> ₹1,000 donated

show:

> **Your ₹1,000 helped provide 20 meals.**

Examples:

* ₹500 → 10 meals
* ₹1,000 → 2 school kits
* ₹2,000 → medical supplies for 5 patients

These impact metrics are configured by NGOs and should be clearly marked as **estimated impact** where appropriate.

---

# 18. Transparency Score

Each NGO/project can receive a transparency score.

### Possible Factors

* Fund utilization reporting
* Update frequency
* Evidence submission
* Verification history
* Project completion
* Financial reporting consistency

Example:

### Transparency Score: 92/100

**Breakdown**

* Financial reporting: 95%
* Evidence: 90%
* Updates: 94%
* Verification: 90%

The score should be presented as an informational metric, not as a guarantee of NGO legitimacy.

---

# 19. Donor Dashboard

Users can access their complete donation history.

### Dashboard

* Total donated
* Active donations
* Completed projects
* Donation history
* Saved NGOs
* Followed projects
* Impact generated
* Pending updates

### Donation History

Each donation displays:

* Donation ID
* NGO
* Project
* Amount
* Allocation
* Date
* Utilization status

---

# 20. Notifications

Notifications should inform donors about important events.

### Events

* Donation successful
* Donation receipt generated
* Project milestone completed
* Funds utilized
* New NGO update
* Evidence uploaded
* Project completed
* Donation requires attention

Channels:

* In-app
* Email
* Push notifications

---

# 21. NGO Dashboard

NGOs receive a dedicated management dashboard.

### Features

* Create projects
* Manage campaigns
* Track donations
* Manage allocations
* Record expenses
* Upload evidence
* Publish updates
* Communicate with donors
* View analytics

### Analytics

* Total funds raised
* Active campaigns
* Donation trends
* Average donation
* Donor retention
* Project completion rate
* Fund utilization rate

---

# 22. Admin Dashboard

Platform administrators can manage the ecosystem.

### Features

* NGO verification
* Project approval
* User management
* Transaction monitoring
* Evidence verification
* Fraud detection
* Complaint management
* Content moderation
* Transparency-score management

---

# 23. Non-Functional Requirements

### Security

* Secure authentication
* Role-based access control
* Encrypted sensitive data
* Secure payment integration
* Audit logs
* Fraud monitoring

### Performance

* Fast project discovery
* Responsive dashboards
* Efficient transaction processing
* Real-time or near-real-time tracking updates

### Scalability

The system should support:

* Multiple NGOs
* Thousands of projects
* Large donor volumes
* High transaction throughput

### Reliability

* Payment failure recovery
* Transaction idempotency
* Automated backups
* Audit trails

---

# 24. User Roles

| Role        | Capabilities                                |
| ----------- | ------------------------------------------- |
| Donor       | Browse, donate, track, chat                 |
| NGO         | Create projects, manage funds, post updates |
| Admin       | Verify, moderate, audit                     |
| Super Admin | Full platform management                    |

---

# 25. MVP Scope

The first version should focus on the core donation + transparency loop.

### MVP Features

1. User authentication
2. Homepage
3. Cause/project discovery
4. Project details
5. Donation allocation
6. Donation cart
7. Checkout/payment
8. Donation receipt
9. Donor dashboard
10. NGO dashboard
11. Fund utilization tracking
12. NGO project updates
13. Basic transparency dashboard
14. Admin NGO verification

### Post-MVP

* Live chat
* Transparency score
* Advanced analytics
* Impact calculator
* AI-powered fraud detection
* Recurring donations
* Mobile application
* Blockchain-based donation ledger
* Public API
* NGO comparison

---

# 26. Success Metrics

### Acquisition

* Number of registered donors
* Number of verified NGOs
* Number of active projects

### Engagement

* Project views
* Donation conversion rate
* Repeat donor rate
* Project follow rate

### Financial

* Total funds donated
* Average donation
* Recurring donation percentage

### Transparency

* Percentage of donations with utilization updates
* Average update frequency
* Evidence verification rate
* Project completion rate

### Product

* Checkout completion rate
* Donation tracking usage
* Donor satisfaction
* NGO adoption rate

---

# 27. Key Differentiator

The platform should not position itself merely as:

> **"A website where you donate to NGOs."**

Instead:

> **"A transparent system where you can see where your donation goes and what impact it creates."**

The fundamental product loop is:

**Discover Cause**
↓
**Choose Allocation**
↓
**Donate**
↓
**Track Funds**
↓
**See Evidence**
↓
**Measure Impact**

That loop is what makes the product more compelling than a standard donation portal.
