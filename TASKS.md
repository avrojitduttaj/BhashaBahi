# BhashaBahi — Canonical Task Tracker (`TASKS.md`)

Single source of truth for BhashaBahi security remediation and functional repair.
Statuses: `TODO` | `IN_PROGRESS` | `BLOCKED` | `DONE`

---

## Phase 0 — Security Incident Containment

### BB-SEC-001: Contain exposed PostgreSQL port and parameterize container credentials
- **Status:** `DONE`
- **Dependencies:** None
- **Scope:** Remove public `5433:5432` port publishing from `docker-compose.yml`, isolate `postgres` on an `internal: true` Docker network, create loopback-only `docker-compose.dev.yml`, replace hardcoded `init-multi-db.sql` with env-driven `init-multi-db.sh`, update `.gitignore`, untrack `tsconfig.tsbuildinfo`, and stop exposed container.
- **Expected files:** `docker-compose.yml`, `docker-compose.dev.yml`, `docker/postgres/init-multi-db.sh`, `.gitignore`, `.gitattributes`
- **Acceptance criteria:** `docker compose config` shows no published `postgres` ports; `postgres` is only on `bhashabahi_internal`.
- **Verification commands:** `docker compose down`, `docker compose config`
- **Actual results:** Exposed container stopped; `init-multi-db.sql` removed; `tsconfig.tsbuildinfo` untracked.
- **Notes / Blockers:** Git history commit `3d321eb` still contains dev-only placeholder strings (documented in `docs/RECTIFICATION_REPORT.md`).

---

## Phase 1 — Full Codebase Audit

### BB-AUD-001: Audit codebase and produce `docs/RECTIFICATION_REPORT.md`
- **Status:** `DONE`
- **Dependencies:** `BB-SEC-001`
- **Scope:** Inspect every page, API route, DB repo, migration, auth module, Docker config, and test; document real state vs. prior claims.
- **Expected files:** `docs/RECTIFICATION_REPORT.md`, `TASKS.md`
- **Acceptance criteria:** Honest inventory of all security, workflow, and test gaps.
- **Verification commands:** Manual inspection of all files in `src/`, `tests/`, `docker/`, and `docs/`.
- **Actual results:** Completed; identified mocked integration tests, missing lint config, read-only stock/customer pages, missing overpayment guard, and production auth/secret fallbacks.

---

## Phase 2 — Reliable Startup, Env Validation & Tooling

### BB-ENV-001: Startup environment validation, ESLint config, and `pnpm` script compatibility
- **Status:** `IN_PROGRESS`
- **Dependencies:** `BB-AUD-001`
- **Scope:** Add `src/lib/config/env.ts` to fail closed in production when `SESSION_SECRET`, `CONTROL_DATABASE_URL`, or secret provider config is missing; add `eslint.config.mjs` so `pnpm lint` runs non-interactively; verify `.env.example`.
- **Expected files:** `src/lib/config/env.ts`, `eslint.config.mjs`, `package.json`, `.env.example`
- **Acceptance criteria:** `pnpm lint`, `pnpm typecheck`, and `pnpm build` succeed; production mode fails clearly on missing secrets.
- **Verification commands:** `pnpm lint`, `pnpm typecheck`, `pnpm build`
- **Actual results:** Pending implementation.

---

## Phase 3 — Authentication & Database-per-Shop Isolation Hardening

### BB-AUTH-001: Harden session auth, demo guard, rate limiting, CSRF/origin checks, and security headers
- **Status:** `TODO`
- **Dependencies:** `BB-ENV-001`
- **Scope:** Require `ALLOW_DEMO_AUTH=true` (and non-production `APP_ENV`) for passwordless demo login; add credentialed login (`email` + `password`/`PIN` with `scrypt` verification) for standard auth; enforce `user.isActive` and `shop.status === 'active'`; fix `COOKIE_SECURE` handling; add rate limiting, origin validation, security headers, and Logout UI.
- **Expected files:** `src/lib/auth/session.ts`, `src/lib/auth/security.ts`, `src/app/api/auth/session/route.ts`, `src/middleware.ts`, `next.config.ts`, `src/components/auth/DemoSessionGate.tsx`, `src/app/settings/page.tsx`
- **Acceptance criteria:** Unauthenticated/cross-shop/inactive/revoked requests fail closed; production disables passwordless demo login; security headers present.
- **Verification commands:** Unit, PostgreSQL integration, and E2E tests.
- **Actual results:** Pending implementation.

---

## Phase 4 & 5 — Core Workflows & Financial Correctness

### BB-FUNC-001: Implement Inventory CRUD and Stock-In API + UI
- **Status:** `TODO`
- **Dependencies:** `BB-AUTH-001`
- **Scope:** Add `POST /api/inventory` (create product), `PATCH /api/inventory/[id]` (edit product), `POST /api/inventory/stock-in` (atomic stock-in with `stock_movements`), and full interactive UI in `src/app/stock/page.tsx`.
- **Expected files:** `src/app/api/inventory/route.ts`, `src/app/api/inventory/[id]/route.ts`, `src/app/api/inventory/stock-in/route.ts`, `src/lib/db/shop-repo.ts`, `src/app/stock/page.tsx`
- **Acceptance criteria:** Products can be created/edited and stock-in recorded atomically; never misclassified as sales.
- **Verification commands:** Integration + E2E tests.
- **Actual results:** Pending implementation.

### BB-FUNC-002: Implement Customer Khata, Ledger View, and Repayment API + UI
- **Status:** `TODO`
- **Dependencies:** `BB-AUTH-001`
- **Scope:** Add `POST /api/customers` (create customer), `GET /api/customers/[id]` (customer ledger), `POST /api/customers/[id]/repayments` (atomic repayment with overpayment rejection); fix `record_repayment` in `src/lib/assistant/services.ts` to reject amounts exceeding outstanding balance; build interactive UI in `src/app/customers/page.tsx`.
- **Expected files:** `src/app/api/customers/route.ts`, `src/app/api/customers/[id]/route.ts`, `src/app/api/customers/[id]/repayments/route.ts`, `src/lib/assistant/services.ts`, `src/app/customers/page.tsx`
- **Acceptance criteria:** Repayments reduce dues exactly once, never alter stock or sales totals, and reject invalid/excessive amounts.
- **Verification commands:** Unit, integration, and E2E tests.
- **Actual results:** Pending implementation.

### BB-FUNC-003: Verify Transactions History, Dashboard, Voice Counter, and Universal Assistant
- **Status:** `TODO`
- **Dependencies:** `BB-FUNC-001`, `BB-FUNC-002`
- **Scope:** Ensure `/transactions` shows both sales (including voided status) and repayments accurately; verify Voice Counter & UniversalVoiceAssistant end-to-end; ensure all UI controls have loading/disabled states and refresh persisted data.
- **Expected files:** `src/app/transactions/page.tsx`, `src/app/api/transactions/route.ts`, `src/components/voice/VoiceCounterClient.tsx`, `src/components/voice/UniversalVoiceAssistant.tsx`
- **Acceptance criteria:** Sample sale (`₹300 total, ₹100 cash, ₹200 credit`) persists atomically and updates dashboard, stock, khata, and history.
- **Verification commands:** E2E tests + manual viewport check.
- **Actual results:** Pending implementation.

---

## Phase 8 & 9 — Real PostgreSQL Integration, E2E, and Docker Verification

### BB-TEST-001: Real PostgreSQL integration & two-shop isolation tests
- **Status:** `TODO`
- **Dependencies:** `BB-FUNC-003`
- **Scope:** Add real PostgreSQL integration tests running against `bhashabahi_control`, `bhashabahi_shop_a`, and `bhashabahi_shop_b` (clean migration/seed, sale persistence, rollback on failure, idempotency, concurrent stock race, repayment reconciliation, stock-in, cross-shop denial, credential isolation).
- **Expected files:** `tests/integration/postgres-e2e.test.ts`, `tests/integration/tenant-isolation.test.ts`, `tests/unit/money-and-commands.test.ts`
- **Acceptance criteria:** All unit and real PostgreSQL integration tests pass.
- **Verification commands:** `pnpm test`, `pnpm test:integration`
- **Actual results:** Pending implementation.

### BB-TEST-002: Playwright browser end-to-end tests & Docker Compose verification
- **Status:** `TODO`
- **Dependencies:** `BB-TEST-001`
- **Scope:** Add Playwright E2E suite covering login, dashboard, sale recording/editing/confirmation, repayment, inventory/stock-in, persistence across navigation, and two-shop isolation; verify `docker compose up --build` with no `.env` file.
- **Expected files:** `e2e/bhashabahi.spec.ts`, `playwright.config.ts`
- **Acceptance criteria:** `docker compose up --build` healthy, Playwright E2E passes, `typecheck`/`lint`/`build` pass.
- **Verification commands:** `docker compose up --build -d`, `pnpm test:e2e`, `pnpm typecheck`, `pnpm lint`, `pnpm build`
- **Actual results:** Pending implementation.

---

## Phase 10 — Documentation & Final Delivery

### BB-DOC-001: Update all required documentation truthfully
- **Status:** `TODO`
- **Dependencies:** `BB-TEST-002`
- **Scope:** Update `README.md`, `TASKS.md`, `docs/SECURITY.md`, `docs/DATA_ISOLATION.md`, `docs/ENVIRONMENT_AND_SECRETS.md`, `docs/THREAT_MODEL.md`, `docs/TESTING.md`, and `docs/IMPLEMENTATION_NOTES.md` with exact verified commands and results.
- **Expected files:** Listed docs and `README.md`
- **Acceptance criteria:** Zero fabricated claims; every command and test result matches actual execution.
- **Verification commands:** Review all deliverables.
- **Actual results:** Pending.
