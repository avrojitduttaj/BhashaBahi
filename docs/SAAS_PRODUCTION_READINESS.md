# BhashaBahi — SaaS Production Readiness Assessment

**Assessment Date:** 2026-12-07

---

## 1. Readiness Summary

| Domain | Current Status | Notes |
|--------|---------------|-------|
| **Core Bookkeeping & Ledger** | Ready (Local/Docker) | Integer-paise math, atomic Postgres transactions, idempotency keys, and tenant isolation are implemented and tested. |
| **TypeScript & Unit Tests** | Passing | `tsc --noEmit` (0 errors) and 31 unit/tenant-isolation tests pass. |
| **PostgreSQL Integration Tests** | Skipped Locally | `tests/integration/postgres-e2e.test.ts` requires a running PostgreSQL instance (`RUN_POSTGRES_TESTS=1`). |
| **Public Website & Demo** | In Progress | Being implemented in Batches 2–4. |
| **Pricing, Trial & Razorpay Billing** | In Progress | Architecture & local verification in Batches 5–7; live billing requires Razorpay account + credentials. |
| **Production Hosting & TLS** | Not Deployed | Requires external cloud host, managed PostgreSQL, domain/DNS, and production secrets. |

---

## 2. Known External Blockers for Live Paid Launch

1. **Razorpay Merchant Account & Live Keys:**
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and created Razorpay Plan IDs (`RAZORPAY_PLAN_STARTER_MONTHLY`, `RAZORPAY_PLAN_PLUS_MONTHLY`) are required for live recurring UPI/Card/eMandate billing.
   - Razorpay Subscriptions eligibility (especially UPI AutoPay / eMandate activation on the merchant account) must be approved by Razorpay KYC/onboarding.
2. **Managed PostgreSQL & Database-per-Shop Provisioning:**
   - Production requires `CONTROL_DATABASE_URL` and a strategy for per-shop database creation (either PostgreSQL role with `CREATEDB` on a dedicated VM/managed instance or pre-provisioned tenant database pool).
3. **Transactional Email Provider:**
   - Trial expiry reminders (Day 23, Day 28, Day 30), password reset emails, and billing receipts require an SMTP/API provider (e.g., Resend, Amazon SES, or Postmark).
4. **Distributed Rate Limiting:**
   - Current `src/lib/auth/security.ts` uses an in-memory `Map`, which is sufficient for a single container/instance but must be backed by Redis or PostgreSQL for multi-instance horizontal scaling.
5. **Production Secrets & Domain:**
   - `SESSION_SECRET` (>= 32 random chars), `APP_ENV=production`, `NODE_ENV=production`, `ALLOW_DEMO_AUTH=false`, `COOKIE_SECURE=true`, and HTTPS reverse proxy.
