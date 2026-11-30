# BhashaBahi — Testing & Verification Report (`docs/TESTING.md`)

## Current verification — 2026-11-30

- **TypeScript:** `node .\node_modules\typescript\bin\tsc --noEmit` — passed after the production build completed.
- **Unit and mocked tenant-isolation suite:** `node .\node_modules\vitest\vitest.mjs run` — 31 passed; 4 real PostgreSQL tests skipped.
- **Production build:** `node .\node_modules\next\dist\bin\next build` — passed outside the restricted sandbox; all 19 routes compiled with no lint warnings.
- **Diff hygiene:** `git diff --check` — passed.
- **Docker runtime:** Not available; `docker info` could not connect to `dockerDesktopLinuxEngine`.
- **Live speech:** Not demonstrated in this environment. The supported Wispr path is Flow dictation into the focused editable field; browser speech is a separate fallback.
- **Correction to earlier report:** The documented `platform-api.wisprflow.ai/api/v1/dash/api` raw-audio integration was not verifiable in official Wispr docs and has been removed. Do not use the historical REST API verification claims below as current facts.

**Last verified:** 2026-11-30

---

## 1. Earlier Automated Verification (2026-11-29)

The detailed results below record the earlier verification pass. They are not claims that the PostgreSQL integration suite or Docker app runtime was rerun on 2026-11-30. The current run above is authoritative for this build.

### TypeScript Strict Check
- **Command:** `.\node_modules\.bin\tsc --noEmit` (equivalent to `pnpm typecheck`)
- **Result:** **PASSED** (exit code 0, 0 errors).

### ESLint Check
- **Command:** `.\node_modules\.bin\next lint` (equivalent to `pnpm lint`)
- **Result:** **PASSED** (exit code 0, 1 warning: unused `subtractPaise` in `src/lib/assistant/router.ts`).

### Unit & Mocked Tenant-Isolation Tests (Vitest)
- **Command:** `.\node_modules\.bin\vitest run`
- **Result:** **PASSED** — 4 test files passed (**31/31 tests passed**), 1 PostgreSQL suite skipped unless `RUN_POSTGRES_TESTS=1`:
  - `tests/unit/money-and-commands.test.ts` (9 tests): exact paise arithmetic, INR formatting, Round 2 sample sale (`₹300` total, `₹100` cash, `₹200` credit), ambiguity clarification, WAV encoder.
  - `tests/unit/universal-assistant.test.ts` (10 tests): universal voice assistant NLU & schemas.
  - `tests/unit/security-and-env.test.ts` (5 tests): `scrypt` password hashing/verification, fail-closed production env validation, rate limiting, same-origin CSRF check.
  - `tests/integration/tenant-isolation.test.ts` (7 tests): mocked control-store tenant routing, role restrictions, revoked membership, secret failure, signed session cookie tamper check.

### Real PostgreSQL Integration & Two-Shop Isolation Tests
- **Command:** `$env:RUN_POSTGRES_TESTS='1'; .\node_modules\.bin\vitest run tests/integration/postgres-e2e.test.ts` (against `bhashabahi-postgres` via `docker-compose.dev.yml` on `127.0.0.1:5433`)
- **Result:** **PASSED** — **4/4 tests passed**:
  - Database-level credential isolation (`shop_a_user` rejected when connecting to `bhashabahi_shop_b`).
  - Real `resolveTenantContext` routing (`shop_a` -> `bhashabahi_shop_a`, `shop_b` -> `bhashabahi_shop_b`), cross-shop denial (`403 FORBIDDEN_SHOP`), and staff role denial (`403 FORBIDDEN_ROLE`).
  - Atomic sale persistence (`₹300` total, `₹100` cash, `₹200` credit), idempotent replay, atomic rollback on insufficient stock, repayment balance reduction + overpayment rejection, and stock-in without affecting sales.
  - Concurrent sale race test confirming stock never becomes negative.

### Docker Compose Configuration
- **Command:** `docker compose config --quiet`
- **Result:** **PASSED** (exit code 0). Confirmed `postgres` has no published host ports and is attached only to `bhashabahi_internal` (`internal: true`).

---

## 2. Checks Not Completed / Blocked by Environment

- **Docker Compose App Runtime (`docker compose up --build -d`):** The earlier Docker image `next build` stage compiled and built 21 routes, but Docker Desktop crashed during the runner image copy (`Error response from daemon: Docker Desktop is unable to start`), preventing final container startup. The current source build contains 19 routes; Docker runtime remains unverified.
- **Playwright Browser End-to-End (`pnpm test:e2e`):** `e2e/bhashabahi.spec.ts` and `playwright.config.ts` are written and Chromium is installed, but execution could not run because Docker Desktop (which hosts the PostgreSQL and app containers) stopped on the host.
- **Live Wispr Flow Dictation Test:** Not run in this environment. Verify Flow dictation into the focused command field on the submission device; browser speech and editable text are separate fallbacks.
