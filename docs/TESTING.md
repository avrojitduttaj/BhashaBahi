# BhashaBahi — Testing & Verification Report (`docs/TESTING.md`)

## Current verification — 2026-11-30

- **TypeScript:** `node .\node_modules\typescript\bin\tsc --noEmit` — passed for the current voice-first branch.
- **Repayment demo:** Against the rebuilt local app, `रवि ने 100 रुपए का उधार वापस किया` returned a repayment amount clarification because Ravi has ₹10 outstanding; entering ₹10 returned the expected confirmation preview. Null numeric clarification fields no longer cause a request-validation error.
- **Docker production build/runtime:** `docker compose up --build -d` completed successfully; all 19 Next routes built, app container restarted, and PostgreSQL reported Healthy.
- **Locale parsing smoke checks:** Manually exercised Bengali, Gujarati, and Tamil sale examples, a repayment example, a Gujarati stock-in, and a Bengali daily-sales query. These were focused smoke checks, not the automated suite.
- **Unit suite:** The previous snapshot had 31 passed and 4 PostgreSQL tests skipped; the suite was not rerun against this branch.
- **Diff hygiene:** `git diff --check` — passed after the verification-note update (only Git line-ending warnings).
- **Live speech:** Browser speech and on-device recognition have not been demonstrated. Wispr Flow inserts dictation into the focused editable field. Eleven speech locale choices are exposed; actual locale/mixed-language recognition varies by browser and device.
- **Correction to earlier report:** The documented `platform-api.wisprflow.ai/api/v1/dash/api` raw-audio integration was not verifiable in official Wispr docs and has been removed. Do not use the historical REST API verification claims below as current facts.

**Last verified:** 2026-11-30

---

## 1. Earlier Automated Verification (2026-11-29)

The detailed results below record earlier verification passes. They are not claims that the PostgreSQL integration suite or browser E2E flow was rerun on this branch. The current run above is authoritative for this build.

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

- **Database-backed walkthrough:** Containers are running, but signing in and completing persisted sale/repayment/stock-in flows after restart has not been verified in this branch.
- **Playwright Browser End-to-End (`pnpm test:e2e`):** `e2e/bhashabahi.spec.ts` and `playwright.config.ts` are present. It was not run on this branch.
- **Live speech and locale accuracy:** Not tested on the submission device. Confirm microphone recognition, editable transcript correction, and the promised mother-tongue plus English/mixed-language commands on that device.
