# BhashaBahi — SaaS Implementation Plan

**Baseline Audit Date:** 2026-12-07  
**Repository:** BhashaBahi (Next.js 15.2.0 App Router, React 19, TypeScript `strict: true`, Tailwind CSS v4, PostgreSQL 16 via `pg`, Vitest, Playwright, `pnpm`)

---

## 1. Baseline Repository Audit

### 1.1 What Already Exists & Works
- **Core Bookkeeping Workflows:**
  - Dashboard (`src/app/page.tsx`, `/api/dashboard`) showing Today's Sales, Cash Received, Credit Created, Repayments Received, Total Outstanding Dues, Low Stock count, and Recent Transactions.
  - Voice Counter (`src/app/voice/page.tsx`, `/api/voice/transcribe`, `/api/commands/interpret`, `/api/sales/confirm`) supporting Wispr Flow API proxy, Web Speech API fallback, and editable transcript with deterministic bill preview and atomic sale confirmation.
  - Customers / Khata (`src/app/customers/page.tsx`, `/api/customers`, `/api/customers/[id]/repayments`) with credit balances and repayment recording.
  - Inventory / Stock (`src/app/stock/page.tsx`, `/api/inventory`, `/api/inventory/stock-in`) with low-stock thresholds and stock movements.
  - Transactions (`src/app/transactions/page.tsx`, `/api/transactions`) and Universal Voice Assistant (`src/components/voice/UniversalVoiceAssistant.tsx`, `/api/assistant/interpret`, `/api/assistant/execute`).
  - Settings (`src/app/settings/page.tsx`) with Light/Dark/System theme and session management.
- **Database-per-Shop Tenant Isolation:**
  - Control database (`bhashabahi_control` in `src/lib/db/migrations/control.sql`) storing `users`, `shops`, `shop_memberships`, `shop_db_assignments`, and `platform_audit_logs`.
  - Isolated shop databases (`src/lib/db/migrations/shop.sql`) storing `products`, `customers`, `sales`, `sale_items`, `payments`, `credit_ledger_entries`, `stock_movements`, `idempotency_records`, `shop_audit_logs`.
  - Fail-closed tenant router (`src/lib/db/tenant-router.ts`) checking user active status, membership, role permissions, shop status, DB assignment, and secret resolution.
- **Financial & Security Foundations:**
  - Integer paise arithmetic (`src/lib/money/paise.ts`) with `chk_payment_split` DB constraint and `idempotency_records`.
  - `scrypt` password hashing (`src/lib/auth/password.ts`), HMAC-SHA256 signed HTTP-only session cookies (`src/lib/auth/session.ts`), same-origin CSRF checks and sliding-window rate limiting (`src/lib/auth/security.ts`), and security headers in `next.config.ts`.
- **Baseline Checks (Verified):**
  - `pnpm typecheck`: Passed (0 errors).
  - `pnpm lint`: Passed (1 unused-import warning in `src/lib/assistant/router.ts`, fixed in Batch 1).
  - `pnpm test`: 4 unit/tenant-isolation test files passed (31 tests); `tests/integration/postgres-e2e.test.ts` (4 tests) skipped when PostgreSQL is not running.
  - Working tree: Clean except untracked `output/` and `tmp/` directories.

### 1.2 What Is Missing for Commercial SaaS
1. **Brand Design System:** Current CSS tokens (`#F7F7F2`, `#245B43`) need to be updated to the BhashaBahi brand palette (`#173F35` deep forest green, `#FAF7F0` warm ivory, `#E8A23A` saffron gold, `#DCE9DF` sage green, `#282D2A` ink charcoal, `#FFFFFF` white) with reusable UI components.
2. **Public Marketing Website:** `/` is currently the authenticated dashboard. Need to move the authenticated dashboard to `/dashboard` and implement public routes (`/`, `/features`, `/how-it-works`, `/pricing`, `/demo`, `/faq`, `/about`, `/contact`, `/login`, `/signup`, `/terms`, `/privacy`, `/refund-policy`).
3. **Isolated Interactive Demo:** `/demo` with fictional kirana data, visible demo banner, interactive sale/repayment simulation, balance updates, and reset—completely isolated from real shop DBs.
4. **Pricing, Trial & Onboarding:** Server-controlled plan catalogue (`Starter` ₹99/mo = 9900 paise, `Plus` ₹199/mo = 19900 paise, 30-day free trial), self-serve `/signup` with safe shop provisioning, trial countdown/expiry UX, and entitlement enforcement.
5. **Subscription Billing (Razorpay):** Control-plane billing tables (`subscriptions`, `billing_events`, `billing_invoices`), Razorpay Subscriptions checkout initiation, HMAC-SHA256 webhook signature verification, idempotent webhook processing, payment failure/cancellation/reactivation flows, and billing settings UI.
6. **Operational & Commercial Docs:** Complete SaaS architecture, pricing/entitlements, trial lifecycle, payment provider setup, billing security, deployment, unit economics, and launch checklist.

---

## 2. Batch Implementation Plan

| Batch | Scope | Key Deliverables | Verification |
|-------|-------|------------------|--------------|
| **Batch 1** | Audit & Baseline Docs | `SAAS_IMPLEMENTATION_PLAN.md`, `SAAS_ARCHITECTURE.md`, `SAAS_PRODUCTION_READINESS.md`, lint cleanup | `pnpm lint`, `pnpm typecheck` |
| **Batch 2** | Design System & Dashboard Move | Brand tokens in `globals.css`, shared UI components (`Button`, `Card`, `Badge`, `StatusBanner`, `PublicNav`, `PublicFooter`), move dashboard to `/dashboard` | `pnpm typecheck`, `pnpm lint` |
| **Batch 3** | Public Website | `/`, `/features`, `/how-it-works`, `/pricing`, `/faq`, `/about`, `/contact` (+ `/api/contact`), `/terms`, `/privacy`, `/refund-policy`, `/login` | `pnpm typecheck`, `pnpm build` |
| **Batch 4** | Interactive Demo | `/demo` with isolated fictional kirana ledger, sale/repayment simulator, balance recalculation, reset button | Unit/component checks, `pnpm typecheck` |
| **Batch 5** | Pricing, Trial & Signup | `src/lib/billing/plans.ts`, `control.sql` billing tables, `/signup` + `/api/auth/signup`, trial status & countdown banner, entitlement checks | Unit tests for plans, trial expiry, signup validation |
| **Batch 6** | Razorpay Billing & Webhooks | `src/lib/billing/razorpay.ts`, `/api/billing/subscription`, `/api/billing/checkout`, `/api/billing/cancel`, `/api/billing/webhook` | Unit tests for webhook signature, idempotency, payment failure, cancellation |
| **Batch 7** | Billing Management UI & Regression Tests | `/settings/billing` (or integrated billing tab + `/settings`), regression tests for pricing/trial/webhooks/tenant isolation, update E2E spec | `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build` |
| **Batch 8** | Step 9 Documentation & Final Audit | 7 SaaS docs (`PRICING_AND_ENTITLEMENTS.md`, `TRIAL_LIFECYCLE.md`, `PAYMENT_PROVIDER_SETUP.md`, `BILLING_SECURITY.md`, `SAAS_DEPLOYMENT.md`, `SAAS_UNIT_ECONOMICS.md`, `LAUNCH_CHECKLIST.md`) | Full suite run + final verification |

---

## 3. Components to Reuse (Do Not Replace Unnecessarily)
- `src/lib/money/paise.ts` — Integer paise arithmetic and `formatINR`.
- `src/lib/auth/password.ts`, `src/lib/auth/session.ts`, `src/lib/auth/security.ts` — `scrypt` hashing, HMAC cookies, CSRF origin check, rate limiter.
- `src/lib/db/tenant-router.ts`, `src/lib/db/shop-repo.ts` — Fail-closed DB-per-shop routing and atomic ledger writes.
- `src/components/layout/AppShell.tsx`, `src/components/layout/AuthenticatedPageShell.tsx` — Authenticated navigation shell (update `/` link to `/dashboard`).
- `src/components/voice/VoiceCounterClient.tsx`, `src/components/voice/UniversalVoiceAssistant.tsx` — Existing voice & assistant workflows.
