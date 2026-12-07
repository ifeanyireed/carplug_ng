---
name: carplug-platform
description: >-
  Project architecture, product domain, verified routes, API endpoints, roles,
  test accounts, security invariants, and verification workflows for Carplug
  Nigeria (mycarsNg). Use when working on features, debugging, testing, or
  onboarding to the web_app or backend in this repository.
---

# Carplug Nigeria (`mycarsNg`) Platform Guide

Carplug Nigeria (`mycars.ng`) is a Nigerian automotive Discovery & Verification Engine (DVE) built to solve marketplace trust through independent 150-point technician inspections, fair-price scoring, verified dealer storefronts, masked/tracked leads, and Paystack escrow.

## Current Architecture (Aligned with Working Codebase)

The repository is a unified monorepo with two main subsystems:

- **`web_app/`**: Next.js 16.3 (App Router, Turbopack, React 19, TypeScript, Tailwind CSS v4).
  - Dev server runs with `npm run dev` (`next dev -H 0.0.0.0`) and `allowedDevOrigins` in `next.config.ts` for LAN device testing.
  - Browser API calls in `development` route through `/api-proxy` rewrite (to `https://mycarsng-api-dev.onrender.com/api` by default, or `http://<host>:8080/api` when `NEXT_PUBLIC_API_URL` points to local port `8080`) in [api.ts](file:///Volumes/ReedBreedCC/carplug_ng/web_app/src/services/api.ts).
  - `DemoRoleSwitcher` is rendered only when `process.env.NODE_ENV === "development"`.
- **`backend/`**: Go 1.26 monolith using Gin, GORM, Gorilla WebSocket (`/api/ws`), PostgreSQL/MySQL, Paystack (escrow, webhooks, subscriptions), Cloudinary (media uploads), and Brevo (OTP & transactional email).
  - Entrypoints: `cmd/server`, `cmd/migrate`, `cmd/createadmin`, `cmd/get_otp`.

> Note: Earlier product blueprint concepts such as React Native mobile, Redis, PostGIS, separate Go microservices, and Flutterwave are **not** part of the current codebase.

## Roles & Pre-Verified Dev/Test Accounts

The platform enforces 5 roles (`buyer`, `seller`, `dealer`, `technician`, `admin`). Standard password for seeded demo accounts: `Carplug2026!`.

| Role | Name / Entity | Email | Default Portal |
| :--- | :--- | :--- | :--- |
| `admin` | Super Admin | `mycarsnigeria@gmail.com` | `/admin/dashboard` |
| `dealer` | Dew Autos (Lekki Phase 1) | `carsplug0@gmail.com` | `/dealer/dashboard` |
| `dealer` | Crown Continental Autos (Ikeja GRA) | `dealer.crown@mycars.ng` | `/dealer/dashboard` |
| `dealer` | Apex Exotic Motors (VI Showroom) | `dealer.apex@mycars.ng` | `/dealer/dashboard` |
| `seller` | Babatunde Olumide (Surulere) | `seller.babatunde@mycars.ng` | `/seller/dashboard` |
| `technician` | Musa Danladi, ASE-Cert | `tech.musa@mycars.ng` | `/technician/dashboard` |
| `buyer` | Dr. Chidi Nwosu | `buyer.chidi@mycars.ng` | `/buyer/garage` |

## Core Product Invariants

1. **5-Level Trust Tier Ladder**: Seller Listed -> Documents Uploaded -> Platform Verified -> Technician Inspected -> Premium Verified (150-Point Certified).
2. **Subscription Quotas** ([SubscriptionHelper.ts](file:///Volumes/ReedBreedCC/carplug_ng/web_app/src/services/SubscriptionHelper.ts)):
   - `starter`: ₦0/mo — **3** active listings
   - `basic`: ₦25,000/mo (₦240,000/yr) — **15** active listings
   - `pro`: ₦65,000/mo (₦624,000/yr) — **60** active listings
   - `premium`: ₦150,000/mo (₦1,440,000/yr) — **9999** (Unlimited) active listings
3. **Security & Financial Integrity** ([routes.go](file:///Volumes/ReedBreedCC/carplug_ng/backend/routes/routes.go)):
   - Public signup (`POST /api/auth/register`) cannot self-assign `admin`; admin provisioning uses `backend/cmd/createadmin`.
   - Vehicle mutations (`PUT`/`DELETE /api/vehicles/:id`) enforce owner or `admin` checks.
   - Inspection report submission (`POST /api/inspections/:id/report`) atomically releases escrow to the technician wallet, upgrades the vehicle trust tier, and sets the health score inside one DB transaction.
   - Paystack webhooks (`POST /api/payments/webhook`) verify HMAC SHA-512 `x-paystack-signature`.
   - Auth endpoints are rate-limited (`3–10 req/min`) and `AUTO_MIGRATE`/`AUTO_SEED` default to `false` in release mode.
   - **Contact & Privacy Gating**: `ownerPhone` on `Vehicle` is private and **never** exposed on public endpoints/frontend (visible only on authenticated dashboard `GET /api/seller/listings` / `/dealer/vehicles`). Dealer `sellerPhone` / WhatsApp is only exposed for paid (non-free) dealer plans; for free-tier (`Starter Showroom`) dealers, public phone numbers are hidden and both WhatsApp (`GET /api/vehicles/:id/contact`) and in-app chat (`POST /api/conversations`) redirect to the platform admin.

## Verification & Testing

- **Frontend typecheck & lint**: `./web_app/node_modules/.bin/tsc -p web_app/tsconfig.json --noEmit` and `npm --prefix web_app run lint`.
- **Backend unit tests**: `cd backend && go test ./...`.
- **End-to-end flow scripts (repo root)**: `test_flow1.js` through `test_flow12.js`, `test_phase3.js`, `test_phase4.js`, and `test_verified_flow.js`.

## Detailed References

- [Routes and API Endpoints](./references/routes-and-apis.md) — Verified `web_app` App Router pages and `backend` Gin endpoints.
- [Product Vocabulary and 12 Verification Flows](./references/product-and-flows.md) — Core domain concepts, glossaries, and operational test flows.
- [Database Models, Environment & Service Patterns](./references/database-and-env.md) — GORM tables, env vars, and frontend client/auth patterns.
