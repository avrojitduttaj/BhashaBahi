# BhashaBahi — Audit & Rectification Report

**Audit Date:** 2026-11-29  
**Repository:** `BhashaBahi`  
**Base Commit Audited:** `3d321eb` (plus uncommitted working-tree changes in `src/app/api/assistant/`, `src/lib/assistant/`, `src/components/voice/UniversalVoiceAssistant.tsx`, `src/lib/commands/parser.ts`, and page components)

---

## 1. Executive Summary

Prior documentation and `TASKS.md` claimed all 14 implementation tasks (`BB-001` through `BB-014`) were `DONE`. Direct inspection of the running environment, configuration, source code, and tests revealed critical security exposures, broken or missing core workflows, mocked-only integration tests, and failing tooling checks.

---

## 2. Actual Current Architecture

- **Framework:** Next.js `15.2.0` (App Router) with React `19.0.0`, TypeScript `5.7.3` (strict mode), Tailwind CSS `4.0.9`, Zod `3.24.2`, `pg` `8.13.3`, Vitest `3.0.7`.
- **Database Topology:**
  - `bhashabahi_control` (Control-plane DB: `users`, `shops`, `shop_memberships`, `shop_db_assignments`, `platform_audit_logs`).
  - `bhashabahi_shop_a` (Sharma Kirana Store) & `bhashabahi_shop_b` (Gupta Provision Store), each with its own schema (`products`, `customers`, `sales`, `sale_items`, `payments`, `credit_ledger_entries`, `stock_movements`, `idempotency_records`, `shop_audit_logs`).
- **Voice Input:**
  - `POST /api/voice/transcribe` proxies 16 kHz mono 16-bit PCM WAV base64 audio to Wispr Flow REST API (`https://platform-api.wisprflow.ai/api/v1/dash/api`) when `WISPR_FLOW_API_KEY` is configured.
  - Browser `SpeechRecognition` / `webkitSpeechRecognition` fallback and editable textarea fallback.

---

## 3. Database Exposure & Secret-Handling Findings (Phase 0)

| # | Severity | Finding | Location | Remediation |
|---|---|---|---|---|
| 1 | **CRITICAL** | PostgreSQL container `bhashabahi-postgres` published port `5433->5432` on `0.0.0.0` and `[::]` in `docker-compose.yml` (confirmed live via `docker ps`). | `docker-compose.yml` | Removed `ports` from `postgres` in `docker-compose.yml`; added internal-only Docker network (`internal: true`). Created `docker-compose.dev.yml` bound strictly to `127.0.0.1` for opt-in host-side testing. |
| 2 | **HIGH** | Hardcoded development passwords in `docker-compose.yml`, `docker/postgres/init-multi-db.sql`, `src/lib/db/control.ts`, and `src/lib/db/init.ts`. | `docker-compose.yml`, `init-multi-db.sql`, `control.ts`, `init.ts` | Replaced `init-multi-db.sql` with `init-multi-db.sh` reading env vars; removed hardcoded credential fallbacks when running in production (`APP_ENV=production`); added startup env validation. |
| 3 | **HIGH** | `SESSION_SECRET` fell back to an ephemeral secret even when `NODE_ENV === "production"`, and `docker-compose.yml` set `NODE_ENV=production` with a hardcoded default `SESSION_SECRET`. | `src/lib/auth/session.ts`, `docker-compose.yml` | Enforce fail-closed startup validation in production (`APP_ENV=production`); explicitly separate `local-docker` demo mode from production. |
| 4 | **MEDIUM** | `tsconfig.tsbuildinfo` was tracked in Git, and `.gitignore` lacked exclusions for `*.dump`, `*.sql.gz`, `data/`, `pgdata/`, `secrets/`, and `.env.*`. | `.gitignore`, Git index | Updated `.gitignore` and ran `git rm --cached tsconfig.tsbuildinfo`. |
| 5 | **INFO** | Git history (`3d321eb`) contains the initial dev-only placeholder passwords in `docker-compose.yml` and `init-multi-db.sql`. Removing them from HEAD does not purge them from Git history; if any real credentials were ever committed, history rewrite (`git filter-repo`) and credential rotation would be required. | Git commit `3d321eb` | Documented in `docs/ENVIRONMENT_AND_SECRETS.md` and `docs/RECTIFICATION_REPORT.md`. |

---

## 4. Authentication & Authorization Gaps

1. **Passwordless demo login enabled in production:** `POST /api/auth/session` allowed anyone to log into `sharma_kirana` or `gupta_provision` with `{ profile }` even when `NODE_ENV === "production"`, with no rate limiting or origin/CSRF check.
2. **Cookie `secure` flag mismatch:** `res.cookies.set` used `secure: process.env.NODE_ENV === "production"`, which breaks HTTP `localhost:3000` sessions in `docker compose up` (which sets `NODE_ENV=production`) on browsers/clients that enforce `Secure` over HTTPS.
3. **Session `GET` missing status checks:** `GET /api/auth/session` did not verify `user.isActive` or `shop.status === "active"`.
4. **No real credential login or logout UI:** `DemoSessionGate.tsx` only offered one-click demo buttons; `settings/page.tsx` had no Sign Out / Logout button.
5. **No rate limiting or security headers:** Missing `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and auth/API rate limiting.

---

## 5. Broken or Incomplete User Workflows

1. **Inventory & Product Management (`/stock` & `/api/inventory`):**
   - `GET /api/inventory` existed, but there were no UI controls or dedicated REST endpoints to create products, edit product prices/thresholds, or record supplier stock-in.
2. **Customer Khata & Repayments (`/customers` & `/api/customers`):**
   - `GET /api/customers` existed, but `/customers` was read-only: no create-customer form, no customer ledger history view, and no UI form to record a debt repayment.
   - `src/lib/assistant/services.ts` (`record_repayment`) did **not** reject excessive repayments exceeding the customer's outstanding balance, allowing negative balances.
3. **Transactions History (`/transactions`):**
   - Listed sales, but did not display repayments or transaction status (`confirmed` vs `voided`) clearly, nor allow filtering/refreshing cleanly.
4. **Voice Counter & Assistant:**
   - Uncommitted `UniversalVoiceAssistant` and `src/lib/assistant/*` existed alongside `VoiceCounterClient`, with `pnpm lint` never configured (`next lint` prompted interactively and failed).
5. **Linting & Tooling:**
   - `pnpm lint` failed with exit code 1 because no `eslint.config.mjs` existed and `next lint` tried to run an interactive setup wizard.
   - `pnpm` scripts in `TASKS.md` were documented as `npm run ...` despite `pnpm-lock.yaml` being the canonical lockfile.

---

## 6. Existing Tests vs. Verified Behavior

- **Unit tests (`tests/unit/money-and-commands.test.ts`, `tests/unit/universal-assistant.test.ts`):** 19 tests passed, but lacked coverage for excessive repayments, stock-in, product CRUD, permission checks, and malformed inputs.
- **Integration tests (`tests/integration/tenant-isolation.test.ts`):** Claimed "Database-per-Shop Tenant Isolation", but **used `createMockControlStore()` and never connected to PostgreSQL**. No real PostgreSQL transaction, rollback, idempotency, concurrency, or cross-DB credential isolation was ever tested.
- **End-to-end tests:** Zero Playwright/browser tests existed.

---

## 7. Prioritized Remediation Checklist

1. **Phase 0 (Immediate — Done):** Stop exposed `bhashabahi-postgres` container; remove `ports` from `docker-compose.yml`; add `internal: true` network; parameterize DB init credentials via `init-multi-db.sh`; update `.gitignore` and untrack `tsconfig.tsbuildinfo`.
2. **Phase 2 (Startup & Config):** Add startup env validation (`src/lib/config/env.ts`), fail closed in production, fix `.env.example`, configure ESLint (`eslint.config.mjs`), and verify `pnpm` scripts.
3. **Phase 3 (Auth & Isolation):** Guard demo login behind `ALLOW_DEMO_AUTH=true` (non-prod/local-docker only), add password/PIN verification for standard login, enforce `user.isActive` & `shop.status`, add rate limiting, origin/CSRF checks, and security headers in `next.config.ts` / middleware.
4. **Phase 4 & 5 (Workflows & Financial Correctness):**
   - Implement `POST /api/inventory` (create product), `PATCH /api/inventory/[id]` (edit product), `POST /api/inventory/stock-in` (atomic stock-in).
   - Implement `POST /api/customers` (create customer), `GET /api/customers/[id]` (ledger details), `POST /api/customers/[id]/repayments` (atomic repayment with overpayment rejection).
   - Fix `record_repayment` in `src/lib/assistant/services.ts` to reject repayments exceeding outstanding dues.
   - Repair `/stock`, `/customers`, `/transactions`, and `/settings` UIs with full interactive forms, loading/disabled states, confirmation, and logout.
5. **Phase 6 & 7 (Voice & UI):** Audit and verify Wispr Flow adapter, browser speech fallback, and text fallback; verify mobile and desktop layouts.
6. **Phase 8 & 9 (Real Tests & Verification):** Add real PostgreSQL integration tests (two shops, atomic rollback, concurrency, idempotency, cross-tenant denial) and Playwright E2E tests; run `typecheck`, `lint`, `test`, `build`, `docker compose config`, and `docker compose up --build`.
7. **Phase 10 (Docs):** Update `README.md`, `TASKS.md`, `docs/SECURITY.md`, `docs/DATA_ISOLATION.md`, `docs/ENVIRONMENT_AND_SECRETS.md`, `docs/THREAT_MODEL.md`, `docs/TESTING.md`, and `docs/IMPLEMENTATION_NOTES.md`.
