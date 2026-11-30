# BhashaBahi — Canonical Task Tracker (`TASKS.md`)

Single source of truth for BhashaBahi security remediation and functional repair.
Statuses: `TODO` | `IN_PROGRESS` | `BLOCKED` | `DONE`

## Submission sprint — current release gate

The release gate is a reviewer completing a real shopkeeping task through the command desk and seeing persisted effects. Earlier task statuses below record past implementation claims; this sprint section is the current, evidence-based status.

### BB-SUB-001: Unify the voice-first counter
- **Status:** `DONE`
- **Scope:** Make `/voice` the guided entry point for sales, repayments, stock receipts, and shop questions; pass examples into the shared assistant.
- **Acceptance:** A reviewer can start each supported command from one counter without finding a second assistant UI.
- **Actual result:** `/voice` now provides four guided workflows and opens the shared assistant with the selected example.

### BB-SUB-002: Make review and result legible
- **Status:** `DONE`
- **Scope:** Show line totals and spoken combined-price meaning, cash/credit allocation, projected stock, readable persisted receipts, and explicit cancellation behavior.
- **Acceptance:** The reviewer can understand what will change before confirming and can see the saved business result after commit.
- **Actual result:** Sale preview and commit receipt updated; an invalid cash allocation is rejected in the UI rather than silently clamped.

### BB-SUB-003: Verify the local build and core regression suite
- **Status:** `DONE`
- **Scope:** Typecheck, existing unit/mocked-isolation suite, and production build.
- **Actual result:** TypeScript passed; Vitest passed 31/31 with 4 PostgreSQL integration tests skipped; Next production build passed with no lint warnings.

### BB-SUB-004: Verify database-backed end-to-end runtime
- **Status:** `IN_PROGRESS`
- **Dependencies:** `BB-SUB-003`
- **Scope:** Start Docker Compose with a clean local state, sign in, complete sale/repayment/stock-in flows, and confirm persisted dashboard, stock, ledger, and history updates.
- **Acceptance:** All reviewer-facing flows work against PostgreSQL after restart; no mock success or transient-only data.
- **Actual result:** Current branch Docker image built successfully; app started and PostgreSQL reported Healthy. The persisted business-flow walkthrough and post-restart checks remain unverified.

### BB-SUB-005: Verify genuine speech and provider claims
- **Status:** `IN_PROGRESS`
- **Dependencies:** `BB-SUB-004`
- **Scope:** Demonstrate the available microphone path on the submission device, confirm the transcript is editable, and label Wispr Flow dictation versus browser speech or configured transcription accurately.
- **Acceptance:** A real transcript can be corrected and processed; documentation/demo narration matches the mechanism actually used.
- **Actual result:** `/voice` now has a prominent one-tap browser speech action and 11 locale choices, plus editable transcript review. Parse-only normalization was manually smoke-checked for Bengali, Gujarati, and Tamil examples. Live microphone/provider behavior and mother-tongue recognition accuracy remain unverified on the submission device; Wispr Flow remains external dictation into the field.

### BB-SUB-006: Submission walkthrough and final artifact check
- **Status:** `TODO`
- **Dependencies:** `BB-SUB-004`, `BB-SUB-005`
- **Scope:** Do one clean reviewer walkthrough; verify repository/demo/deck links and keep the three-minute demo aligned with the implementation.
- **Acceptance:** No task is described as done unless the reviewer can repeat it from the documented setup.
- **Actual result:** Pending runtime and voice verification.

**Six-hour priority:** Complete BB-SUB-004 first, BB-SUB-005 second, then use remaining time for the walkthrough and submission assets. Defer non-core features until these pass.

---

## Phase 0 — Security Incident Containment

### BB-SEC-001: Contain exposed PostgreSQL port and parameterize container credentials
- **Status:** `DONE`
- **Dependencies:** None
- **Scope:** Remove public `5433:5432` port publishing from `docker-compose.yml`, isolate `postgres` on an `internal: true` Docker network, create loopback-only `docker-compose.dev.yml`, replace hardcoded `init-multi-db.sql` with env-driven `init-multi-db.sh`, update `.gitignore`, untrack `tsconfig.tsbuildinfo`, and stop exposed container.
- **Expected files:** `docker-compose.yml`, `docker-compose.dev.yml`, `docker/postgres/init-multi-db.sh`, `.gitignore`, `.gitattributes`
- **Acceptance criteria:** `docker compose config` shows no published `postgres` ports; `postgres` is only on `bhashabahi_internal`.
- **Verification commands:** `docker compose down`, `docker compose config --quiet`
- **Actual results:** Exposed container stopped; `init-multi-db.sql` removed; `tsconfig.tsbuildinfo` untracked; `docker compose config --quiet` passed.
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
- **Actual results:** Completed and documented in `docs/RECTIFICATION_REPORT.md`.

---

## Phase 2 — Reliable Startup, Env Validation & Tooling

### BB-ENV-001: Startup environment validation, ESLint config, and `pnpm` script compatibility
- **Status:** `DONE`
- **Dependencies:** `BB-AUD-001`
- **Scope:** Add `src/lib/config/env.ts` to fail closed in production when `SESSION_SECRET`, `CONTROL_DATABASE_URL`, or secret provider config is missing; add `.eslintrc.json` so `next lint` runs non-interactively; verify `.env.example`.
- **Expected files:** `src/lib/config/env.ts`, `.eslintrc.json`, `package.json`, `.env.example`
- **Acceptance criteria:** `tsc --noEmit` and `next lint` pass; production mode fails clearly on missing secrets.
- **Verification commands:** `.\node_modules\.bin\next lint`, `.\node_modules\.bin\tsc --noEmit`
- **Actual results:** Both passed (exit code 0).

---

## Phase 3 — Authentication & Database-per-Shop Isolation Hardening

### BB-AUTH-001: Harden session auth, demo guard, rate limiting, CSRF/origin checks, and security headers
- **Status:** `DONE`
- **Dependencies:** `BB-ENV-001`
- **Scope:** Require `ALLOW_DEMO_AUTH=true` (and non-production `APP_ENV`) for passwordless demo login; add `scrypt` password verification for standard login; enforce `user.isActive` and `shop.status === 'active'`; fix `COOKIE_SECURE` handling; add rate limiting, origin validation, security headers, and Sign Out UI.
- **Expected files:** `src/lib/auth/session.ts`, `src/lib/auth/password.ts`, `src/lib/auth/security.ts`, `src/app/api/auth/session/route.ts`, `next.config.ts`, `src/components/auth/DemoSessionGate.tsx`, `src/app/settings/page.tsx`
- **Acceptance criteria:** Unauthenticated/cross-shop/inactive/revoked requests fail closed; production disables passwordless demo login; security headers present.
- **Verification commands:** `.\node_modules\.bin\vitest run`
- **Actual results:** Passed in `tests/unit/security-and-env.test.ts` and `tests/integration/postgres-e2e.test.ts`.

---

## Phase 4 & 5 — Core Workflows & Financial Correctness

### BB-FUNC-001: Implement Inventory CRUD and Stock-In API + UI
- **Status:** `DONE`
- **Dependencies:** `BB-AUTH-001`
- **Scope:** Add `POST /api/inventory` (create product), `PATCH /api/inventory/[id]` (edit product), `POST /api/inventory/stock-in` (atomic stock-in with `stock_movements`), and full interactive UI in `src/app/stock/page.tsx`.
- **Expected files:** `src/app/api/inventory/route.ts`, `src/app/api/inventory/[id]/route.ts`, `src/app/api/inventory/stock-in/route.ts`, `src/lib/db/shop-repo.ts`, `src/app/stock/page.tsx`
- **Acceptance criteria:** Products can be created/edited and stock-in recorded atomically; never misclassified as sales.
- **Verification commands:** `.\node_modules\.bin\tsc --noEmit`, PostgreSQL integration test.
- **Actual results:** Passed; `recordStockInAtomic` verified against PostgreSQL.

### BB-FUNC-002: Implement Customer Khata, Ledger View, and Repayment API + UI
- **Status:** `DONE`
- **Dependencies:** `BB-AUTH-001`
- **Scope:** Add `POST /api/customers` (create customer), `GET /api/customers/[id]` (customer ledger), `POST /api/customers/[id]/repayments` (atomic repayment with overpayment rejection); fix `record_repayment` in `src/lib/assistant/services.ts` to reject amounts exceeding outstanding balance; build interactive UI in `src/app/customers/page.tsx`.
- **Expected files:** `src/app/api/customers/route.ts`, `src/app/api/customers/[id]/route.ts`, `src/app/api/customers/[id]/repayments/route.ts`, `src/lib/assistant/services.ts`, `src/app/customers/page.tsx`
- **Acceptance criteria:** Repayments reduce dues exactly once, never alter stock or sales totals, and reject invalid/excessive amounts.
- **Verification commands:** PostgreSQL integration test (`recordRepaymentAtomic` + overpayment rejection).
- **Actual results:** Passed against live PostgreSQL.

### BB-FUNC-003: Verify Transactions History, Dashboard, Voice Counter, and Universal Assistant
- **Status:** `DONE`
- **Dependencies:** `BB-FUNC-001`, `BB-FUNC-002`
- **Scope:** Show sales (with `confirmed` / `voided` status) and repayments separately in `/transactions`; verify Voice Counter honest fallback hierarchy and explicit confirmation.
- **Expected files:** `src/app/transactions/page.tsx`, `src/app/api/transactions/route.ts`
- **Acceptance criteria:** Sample sale (`₹300 total, ₹100 cash, ₹200 credit`) persists atomically and updates dashboard, stock, khata, and history.
- **Verification commands:** `.\node_modules\.bin\tsc --noEmit`, `.\node_modules\.bin\vitest run`
- **Actual results:** Passed.

---

## Phase 8 & 9 — Real PostgreSQL Integration, E2E, and Docker Verification

### BB-TEST-001: Real PostgreSQL integration & two-shop isolation tests
- **Status:** `DONE`
- **Dependencies:** `BB-FUNC-003`
- **Scope:** Real PostgreSQL integration tests running against `bhashabahi_control`, `bhashabahi_shop_a`, and `bhashabahi_shop_b`.
- **Expected files:** `tests/integration/postgres-e2e.test.ts`, `tests/unit/security-and-env.test.ts`
- **Acceptance criteria:** All unit and real PostgreSQL integration tests pass.
- **Verification commands:** `$env:RUN_POSTGRES_TESTS='1'; .\node_modules\.bin\vitest run tests/integration/postgres-e2e.test.ts`
- **Actual results:** 4/4 real PostgreSQL integration tests passed; 31/31 unit + mocked isolation tests passed.

### BB-TEST-002: Playwright browser end-to-end tests & Docker Compose runtime verification
- **Status:** `BLOCKED`
- **Dependencies:** `BB-TEST-001`
- **Scope:** Add Playwright E2E suite (`e2e/bhashabahi.spec.ts`, `playwright.config.ts`) and verify `docker compose up --build -d` + `playwright test`.
- **Expected files:** `e2e/bhashabahi.spec.ts`, `playwright.config.ts`
- **Acceptance criteria:** `docker compose up --build` healthy, Playwright E2E passes.
- **Verification commands:** `docker compose up --build -d`, `.\node_modules\.bin\playwright test`
- **Actual results:** `e2e/bhashabahi.spec.ts` written and Playwright Chromium installed, but Docker Desktop on host crashed (`Error response from daemon: Docker Desktop is unable to start`) during runner stage copy.
- **Notes / Blockers:** Requires restarting Docker Desktop on the host, then running `docker compose up --build -d` and `pnpm test:e2e`.

---

## Phase 10 — Documentation & Final Delivery

### BB-DOC-001: Update all required documentation truthfully
- **Status:** `DONE`
- **Dependencies:** `BB-TEST-001`
- **Scope:** Update `README.md`, `TASKS.md`, `docs/RECTIFICATION_REPORT.md`, `docs/SECURITY.md`, `docs/DATA_ISOLATION.md`, `docs/ENVIRONMENT_AND_SECRETS.md`, `docs/THREAT_MODEL.md`, `docs/TESTING.md`, and `docs/IMPLEMENTATION_NOTES.md`.
- **Expected files:** Listed docs and `README.md`
- **Acceptance criteria:** Zero fabricated claims; every command and test result matches actual execution.
- **Verification commands:** `git status`, `git rev-parse --short HEAD`
- **Actual results:** Completed.
